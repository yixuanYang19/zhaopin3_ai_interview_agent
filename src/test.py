from pathlib import Path

from pymilvus import MilvusClient
from core.config import settings
from milvus.generation.chain import answer
from milvus.ingestion.embeddings import get_embeddings
from milvus.ingestion.pipeline import ingest_documents
from milvus.ingestion.loader import load_document
from milvus.retrieval.hybird import get_hybrid_retriever,get_bm25_retriever
import jieba
from milvus.retrieval.retriever import retrieve
from milvus.generation.llm import get_llm

#测试一：Milvus是否连通
# client = MilvusClient(settings.MILVUS_URI)
# colls = client.list_collections()
# print(colls)

#测试二：嵌入模型是否可用
# vec = get_embeddings().embed_query("测试文本")
# print(vec)

#测试三：文档入库,分块
# r = load_document(Path(r"D:\2026AIGC\summer_2026\interview_agent\test.md"))
# result = ingest_documents(r)
# print(result)

#测试四：文档切片
# retriever = get_hybrid_retriever(10)
# result = retriever.invoke("验收")
# print(result)

#测试五：BM25检索
# text = "验收"
# bm25_retriever = get_bm25_retriever(k=settings.TOP_K)
# result = bm25_retriever.invoke(text)
# print(result)

#测试6：LLM模型是否可用
# llm = get_llm()
# result=llm.invoke("验收")
# print(result.content)

# #测试7：RAG问答模型是否可用
# result=answer("你总结一下这个文件的作用")
# print(result)

#面试提问：1.如何提高模型面试输出的准确率 2.用户提问的query是否需要重写？如何重写可以提升检索的准确度？

#测试8：获取智联招聘岗位爬虫信息
from utils.JobSpider import JobSpider
job_spider = JobSpider()
result = job_spider.search_job("验收")
print(result)



