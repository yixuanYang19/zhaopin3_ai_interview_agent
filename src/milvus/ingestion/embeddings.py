# from langchain_openai import OpenAIEmbeddings
# from core.config import settings

# _embeddings: OpenAIEmbeddings | None = None

# def get_embeddings() -> OpenAIEmbeddings:
#     """
#     获取OpenAIEmbeddings实例
#     """
#     global _embeddings
#     if _embeddings is None:
#         _embeddings = OpenAIEmbeddings(
#             openai_api_key=settings.EMBEDDING_API_KEY,
#             openai_api_base=settings.EMBEDDING_BASE_URL,
#             model=settings.EMBEDDING_MODEL,
#             check_embedding_ctx_length=False
#         )
#     return _embeddings

from langchain_openai import OpenAIEmbeddings
from core.config import settings

_embeddings: OpenAIEmbeddings | None = None

def get_embeddings() -> OpenAIEmbeddings:
    """
    获取OpenAIEmbeddings实例
    """
    global _embeddings
    if _embeddings is None:
        _embeddings = OpenAIEmbeddings(
            openai_api_key=settings.EMBEDDING_API_KEY,
            openai_api_base=settings.EMBEDDING_BASE_URL,
            model=settings.EMBEDDING_MODEL,
            chunk_size=20,   # ✅加在这里！控制单次向量化batch上限
            check_embedding_ctx_length=False
        )
    return _embeddings
