from pydantic import BaseModel, Field
from core.config import settings

class AskRequest(BaseModel):
    question:str = Field(...,description="问题")
    k:int = Field(settings.TOP_K,description="返回结果数量")
    retriever:str = Field("hybird",description="检索器")

class SourceItem(BaseModel):
    id:int = Field(description="id")
    source:str = Field(description="来源")
    snippet:str = Field(description="摘要")

class AskResponse(BaseModel):
    answer:str = Field(description="回答")
    sources:list[SourceItem] = Field(description="来源列表")

class IngestResponse(BaseModel):
    message:str = Field(description="上传结果")
    documents:int = Field(description="上传文档数量")
    chunks:int = Field(description="上传分块数量")