from milvus.retrieval.hybird import get_hybrid_retriever,get_bm25_retriever, get_rag_retriever
from langchain_core.documents import Document
from milvus.retrieval.rerank import rerank
from schema.rag_schema import AskRequest
def retrieve(question:AskRequest,retriever_type:str = "hybird") -> list[Document]:
    """
    检索文档
    """
    retriever = None
    if retriever_type == "hybird":
        retriever = get_hybrid_retriever(question.k)
    else:
        retriever = get_rag_retriever(question.k)
    
    docs = retriever.invoke(question.question)
    #重排
    reranked = rerank(question.question,docs)
    if not reranked:
        return []
    return reranked