from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from typing import Optional


class BannedWordCreate(BaseModel):
    """
    新增屏蔽词请求体
    """
    word: str = Field(..., description="屏蔽词内容", min_length=1, max_length=100)


class BannedWordUpdate(BaseModel):
    """
    修改屏蔽词请求体
    """
    word: str = Field(..., description="新的屏蔽词内容", min_length=1, max_length=100)


class BannedWordInfo(BaseModel):
    """
    屏蔽词响应体
    """
    model_config = ConfigDict(from_attributes=True)
    id: int = Field(..., description="屏蔽词ID")
    word: str = Field(..., description="屏蔽词内容")
    created_at: datetime = Field(..., description="创建时间")
    created_by: Optional[int] = Field(None, description="创建者管理员ID")


class BannedWordListResponse(BaseModel):
    """
    屏蔽词列表响应
    """
    total: int = Field(..., description="总数")
    items: list[BannedWordInfo] = Field(..., description="屏蔽词列表")
