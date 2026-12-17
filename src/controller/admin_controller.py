#管理员接口层：管理所有用户的面试会话记录

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List
from schema.user_schema import UserCreateResponse
from core.security import get_current_admin
from interview.session import (
    list_sessions,
    get_session,
    delete_session,
    delete_evaluation_by_session,
)
from database.session import Session, get_db
from models.UserModel import UserModel

admin_router = APIRouter(prefix="/admin", tags=["管理员后台"], dependencies=[Depends(get_current_admin)])


class SessionSummary(BaseModel):
    """会话摘要（管理员视角）"""
    session_id: str = Field(..., description="会话ID")
    job: str = Field(default="", description="岗位名称")
    company: str = Field(default="", description="公司名称")
    total_questions: int = Field(default=0, description="总题数")
    pass_threshold: int = Field(default=0, description="通过阈值")
    question_count: int = Field(default=0, description="实际问题数量")
    user_id: Optional[int] = Field(default=None, description="所属用户ID")
    username: str = Field(default="", description="所属用户名")
    message_count: int = Field(default=0, description="消息总数")


class SessionListResponse(BaseModel):
    total: int = Field(..., description="总数")
    items: List[SessionSummary] = Field(..., description="会话列表")


class ChatMessage(BaseModel):
    role: str
    content: str


class SessionDetail(BaseModel):
    """会话详情（含完整对话记录）"""
    session_id: str
    job: str
    company: str
    total_questions: int
    pass_threshold: int
    user_id: Optional[int] = None
    username: str = ""
    messages: List[ChatMessage] = []


@admin_router.get("/sessions", response_model=SessionListResponse)
def admin_list_sessions(db: Session = Depends(get_db)):
    """
    列出所有用户的面试会话（管理员）
    """
    sessions = list_sessions()
    # 批量构建 user_id -> username 映射
    user_map = {u.id: u.username for u in db.query(UserModel).all()}
    items = []
    for s in sessions:
        items.append(SessionSummary(
            session_id=s.session_id,
            job=s.job,
            company=s.company,
            total_questions=s.total_questions,
            pass_threshold=s.pass_threshold,
            question_count=s.question_count,
            user_id=s.user_id,
            username=user_map.get(s.user_id, "未知用户") if s.user_id else "未绑定",
            message_count=len(s.messages),
        ))
    return SessionListResponse(total=len(items), items=items)


@admin_router.get("/sessions/{session_id}", response_model=SessionDetail)
def admin_get_session(session_id: str, db: Session = Depends(get_db)):
    """
    查看某个面试会话的完整对话记录（管理员）
    """
    s = get_session(session_id)
    if s is None:
        raise HTTPException(status_code=404, detail="会话不存在")
    username = ""
    if s.user_id:
        u = db.query(UserModel).filter(UserModel.id == s.user_id).first()
        username = u.username if u else "未知用户"
    return SessionDetail(
        session_id=s.session_id,
        job=s.job,
        company=s.company,
        total_questions=s.total_questions,
        pass_threshold=s.pass_threshold,
        user_id=s.user_id,
        username=username,
        messages=[ChatMessage(role=m["role"], content=m["content"]) for m in s.messages],
    )


@admin_router.delete("/sessions/{session_id}")
def admin_delete_session(session_id: str):
    """
    删除某个面试会话及其评估（管理员）
    """
    s = get_session(session_id)
    if s is None:
        raise HTTPException(status_code=404, detail="会话不存在")
    delete_evaluation_by_session(session_id)
    delete_session(session_id)
    return {"message": "会话已删除", "session_id": session_id}
