
from core.config import settings
from milvus.ingestion.vectorstore import get_milvus_store
from langchain_core.documents import Document
from pathlib import Path
import pickle
import jieba
from langchain_community.retrievers import BM25Retriever
from langchain_classic.retrievers import EnsembleRetriever


def get_rag_retriever(k:int | None = settings.TOP_K):
    """
    获取RAG检索器
    """
    return get_milvus_store().as_retriever({"k":k})

def load_bm25_docs() -> list[Document]:
    """
    加载BM25缓存
    """
    cache_path = settings.BM25_CACHE_PATH
    path = Path(cache_path)
    if not path.exists():
        return []
    with open(cache_path, "rb") as f:
        return pickle.load(f)

def jieba_tokenize(text:str) -> list[str]:
    """
    使用结巴分词
    """
    return [w for w in jieba.cut(text) if w.strip()]

def get_bm25_retriever(k:int | None = settings.TOP_K):
    """
    获取BM25检索器
    """
    #加载文档
    docs = load_bm25_docs()
    if not docs:
        return None
        #创建BM25检索器
    bm25_retriever = BM25Retriever.from_documents(docs, k=k or settings.TOP_K, preprocess_func=jieba_tokenize)
    return bm25_retriever


def get_hybrid_retriever(k:int | None = settings.TOP_K):
    """
    获取混合检索器
    """
    top_k = k or settings.TOP_K
    vr = get_rag_retriever(k=top_k) 
    bm25_retriever = get_bm25_retriever(k=top_k)
    if bm25_retriever is None: 
        return vr
    return EnsembleRetriever(retrievers=[vr, bm25_retriever], weights=[0.5, 0.5])
        
        