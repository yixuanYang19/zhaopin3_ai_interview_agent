from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.documents import Document



def get_splitter() -> RecursiveCharacterTextSplitter:
    """
    获取文本分割器
    """
    return RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=100,
        separators=["\n\n", "\n", "。", "！", "？", ".", "!", "?", " ",""],
    )

def split_documents(documents: list[Document]) -> list[Document]:
    """
    分割文档
    """
    splitter = get_splitter()
    return splitter.split_documents(documents)