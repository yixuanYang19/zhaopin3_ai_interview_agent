from langchain_openai import ChatOpenAI
from core.config import settings

def get_llm(streaming:bool = False,temperature:float = 0.2):
    """
    获取LLM模型
    """
    return ChatOpenAI(
        api_key=settings.CHAT_API_KEY,
        base_url=settings.CHAT_BASE_URL,
        model=settings.CHAT_MODEL,
        streaming=streaming,temperature=temperature)