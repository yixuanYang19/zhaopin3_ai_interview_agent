from core.config import settings
import pickle
from pathlib import Path
import os
from langchain_core.documents import Document
from milvus.ingestion.spliteer import split_documents
from milvus.ingestion.vectorstore import get_milvus_store
from milvus.ingestion.loader import load_document,load_directory
def save_bm25_cache(chunks: list[Document],append:bool = True):
    """
    保存BM25缓存
    """
    cache_path = settings.BM25_CACHE_PATH
    path = Path(cache_path)
    exsiting = []
    if append and path.exists():
        with open(cache_path, "rb") as f:
            try:
                exsiting = pickle.load(f)
            except Exception as e:
                print(f"[BM25] 加载缓存失败: {e}")
                exsiting = []
    seen = {d.page_content for d in exsiting}
    for d in chunks:
        if d.page_content not in seen:
            exsiting.append(d)
            seen.add(d.page_content)
    with open(cache_path, "wb") as f:
        pickle.dump(exsiting, f)
    

def clear_bm25_cache():
    """
    清除BM25缓存
    """
    cache_path = settings.BM25_CACHE_PATH
    path = Path(cache_path)
    if path.exists():
        path.unlink()

def ingest_documents(documents: list[Document],drop_old:bool = False):
    """
    入库文档
    """
    if not documents:
        return {"documents": 0,"chunks":0}
    chunks = split_documents(documents)
    print(f"[pipeline] 文档分块: {len(documents)} 条 → {len(chunks)} 个chunks")
    #先入库
    store = get_milvus_store(drop_old)
    store.add_documents(chunks)
    #保存到缓存中
    save_bm25_cache(chunks,append=not drop_old)
    print(f"[pipeline] 入库完成: {len(documents)} 条文档, {len(chunks)} 个chunks")
    return {"documents": len(documents),"chunks": len(chunks)}

def ingest_directory(directory:str,drop_old:bool = False):
    """
    入库目录
    """
    documents = load_directory(directory)
    return ingest_documents(documents,drop_old)

def ingest_file(file_path:str|Path,drop_old:bool = False):
    """
    入库文件
    """
    documents = load_document(file_path)
    return ingest_documents(documents,drop_old)