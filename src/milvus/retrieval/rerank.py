from nt import read

from httpx import request
import requests

from core.config import settings
from langchain_core.documents import Document


def rerank(question:str,docs:list[Document],top_n:int | None = None)->list[Document]:
    """
    重排序文档
    """
    if not docs : 
        return []
    top_n = top_n or settings.TOP_K
    url = settings.RERANK_BASE_URL.rstrip("/") + "/rerank"
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {settings.RERANK_API_KEY}"
    }
    payload = {
        "model": settings.RERANK_MODEL,
        "query": question,
        "documents": [doc.page_content for doc in docs],
        "top_n": top_n,
    }
    try:
        resp = requests.post(url,json=payload,headers=headers,timeout=30)
        resp.raise_for_status() # 200 成功 非200 就抛出异常
        results = resp.json().get("results", [])
        reranked = [docs[i["index"]]  for i in results if isinstance(i.get("index"), int) and 0 <= i["index"] < len(docs)]
        if reranked:
            return reranked[:top_n]
    except Exception as e:
        print(f"重排序失败: {e}")
    return docs[:top_n]
