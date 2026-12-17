from langchain_classic.chains.combine_documents import create_stuff_documents_chain

from milvus.generation.llm import get_llm
from milvus.generation.prompts import get_rag_prompt
from milvus.retrieval.retriever import retrieve
from langchain_core.documents import Document
from schema.rag_schema import AskRequest
def _get_combine_chain(streaming:bool):
    """
    创建stuff文档合并链
    """
    return create_stuff_documents_chain(get_llm(streaming),get_rag_prompt())

def answer(question:AskRequest):
    """
    回答问题
    """
    docs = retrieve(question)
    if not docs:
        return {"answer":"知识库为空，请先添加文档到数据库中","sources":[]}
    # 
    result = _get_combine_chain(False).invoke({"question":question.question,"context":docs})
    return {"answer":result,"sources":_extract_sources(docs)}


def _extract_sources(context_docs:list[Document]):
    return [
        {
        "id":index,
        "source":getattr(doc,"metadata",{}).get("source","未知来源"),
        "snippet": doc.page_content[:100]
        }
    for index,doc in enumerate(context_docs,start=1)]


