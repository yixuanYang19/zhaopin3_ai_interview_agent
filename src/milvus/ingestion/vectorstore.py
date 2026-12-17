from langchain_core.callbacks import CallbackManagerForRetrieverRun

from core.config import settings
from milvus.ingestion.embeddings import get_embeddings
from pymilvus import DataType, MilvusClient
from langchain_core.documents import Document
from langchain_core.retrievers import BaseRetriever
import uuid

_PK_FIELD  = "pk"
_TEXT_FIELD = "text"
_SOURCE_FIELD = "source"
_VECTOR_FIELD = "vector"

OUTPUT_FIELDS = [
    _PK_FIELD,
    _TEXT_FIELD,
    _SOURCE_FIELD
]

class MilvusStore:
    def __init__(self, drop_old:bool = False):
        self.collection_name = settings.MILVUS_COLLECTION
        self.embeddings = get_embeddings()
        self.client = MilvusClient(settings.MILVUS_URI)
        if drop_old and self.client.has_collection(self.collection_name):
            self.client.drop_collection(self.collection_name)

    def add_documents(self, documents: list[Document]):
        """
        添加文档到Milvus
        """
        if not documents:
            print("[Milvus] add_documents: 文档列表为空，跳过")
            return
        texts = [d.page_content for d in documents]
        sources = [(d.metadata or {}).get("source", "") for d in documents]
        
        print(f"[Milvus] 正在向量化 {len(texts)} 条文本...")
        vectors = self.embeddings.embed_documents(texts)
        print(f"[Milvus] 向量化完成，向量维度: {len(vectors[0])}")
            
        dim = len(vectors[0])
        # 判断一下是否创建了集合
        if not self.client.has_collection(self.collection_name):
            print(f"[Milvus] 集合 {self.collection_name} 不存在，正在创建...")
            self.create_collection(dim)
            print(f"[Milvus] 集合 {self.collection_name} 创建完成")

        rows = [
            {
                _TEXT_FIELD: text,
                _SOURCE_FIELD: source,
                _VECTOR_FIELD: vector
            }
            for text, source, vector in zip(texts, sources, vectors)
        ]

        print(f"[Milvus] 正在插入 {len(rows)} 条数据到集合 {self.collection_name}...")
        self.client.insert(
            collection_name=self.collection_name,
            data=rows
        )
        print(f"[Milvus] 成功插入 {len(rows)} 条数据到集合 {self.collection_name}")
        self.client.flush(collection_name=self.collection_name)
        print(f"[Milvus] 集合 {self.collection_name} flush 完成，数据已可搜索")
        

    def create_collection(self,dim:int):
        """
        创建Milvus集合
        """
        # 先确定schema
        schema = self.client.create_schema(auto_id=False, enable_dynamic_field=False)
        schema.add_field(_PK_FIELD, DataType.INT64, is_primary=True,auto_id=True)
        schema.add_field(_TEXT_FIELD, DataType.VARCHAR, max_length=65535)
        schema.add_field(_SOURCE_FIELD, DataType.VARCHAR, max_length=65535)
        schema.add_field(_VECTOR_FIELD, DataType.FLOAT_VECTOR, dim=dim)
        idx = self.client.prepare_index_params()
        idx.add_index(_VECTOR_FIELD,index_type="AUTOINDEX",metric_type="COSINE")

        self.client.create_collection(
            collection_name=self.collection_name,
            schema=schema
        )

        self.client.create_index(
            collection_name=self.collection_name,
            index_params=idx
        )

        # 加载集合
        self.client.load_collection(
            collection_name=self.collection_name
        )

    def search(self,query:str,top_k:int = settings.TOP_K,filter:str | None = None)->list[Document]:
        """
        搜索Milvus集合
        """
        #  先判断有没有集合
        if not self.client.has_collection(self.collection_name):
            return []
        # 确保集合已经被加载了
        self.ensure_loaded()
        # 先把query 向量化
        query_vector = self.embeddings.embed_query(query)
        # 执行搜索
        results = self.client.search(
            collection_name=self.collection_name,
            limit=top_k,
            filter=filter,
            data=[query_vector],
            output_fields=OUTPUT_FIELDS
        )
        # print(results)
        return [self.row_to_document(hit.get("entity", {})) for hit in results[0]]

    def query(self,filter:str,top_k:int = settings.TOP_K,out_fields:list[str] = OUTPUT_FIELDS)->list[Document]:
        """
        查询Milvus集合
        """
        out_fields = out_fields or OUTPUT_FIELDS
        #  先判断有没有集合
        if not self.client.has_collection(self.collection_name):
            return []
        # 确保集合已经被加载了
        self.ensure_loaded()
        # 执行搜索
        results = self.client.query(
            collection_name=self.collection_name,
            limit=top_k,
            filter=filter,
            output_fields=out_fields
        )
        return [self.row_to_document(row) for row in results]


    def row_to_document(self,row:dict)->Document:
        """
        将Milvus行转换为Document
        """
        metadata = {
            "source": row.get(_SOURCE_FIELD, ""),
            "pk": row.get(_PK_FIELD, "")
        }

        return Document(
            page_content=row.get(_TEXT_FIELD, ""),
            metadata=metadata
        )

    def ensure_loaded(self):
        """
        确保集合已经被加载了
        """
        try:
            self.client.load_collection(
            collection_name=self.collection_name
        )
        except Exception as e:
            pass

    def as_retriever(self,search_kwargs:dict | None = None)-> BaseRetriever:
        """
        将Milvus集合转换为Retriever
        """
        return MilvusRetriever(store=self,k=(search_kwargs or {}).get("k",settings.TOP_K))

class MilvusRetriever(BaseRetriever):
    store: MilvusStore 
    k:int = settings.TOP_K
    # 实现BaseRetriever的抽象方法
    def _get_relevant_documents(self,query:str,*,run_manager:CallbackManagerForRetrieverRun | None = None)->list[Document]:
        """
        搜索Milvus集合
        """
        return self.store.search(query,top_k=self.k)


def get_milvus_store(drop_old:bool = False)->MilvusStore:
    """
    获取Milvus存储
    """
    return MilvusStore(
        drop_old=drop_old
    )