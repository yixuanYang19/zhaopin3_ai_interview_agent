from fastapi import APIRouter, HTTPException, Depends
from sse_starlette.sse import EventSourceResponse
from schema.interview_schema import (
    StartInterviewRequest, ChatRequest,
    EvaluationInfo, EvaluationListResponse
)
from schema.user_schema import UserCreateResponse
from interview.session import (
    create_session, get_session,
    get_evaluation_by_session,
    list_evaluations, delete_evaluation_by_session,
    Evaluation as EvaluationDomain
)
import json
from interview.chain import start_session,chat,evaluate
from core.security import get_current_user
from database.session import Session, get_db
from dao.banned_word_dao import select_all_banned_word_strings

interview_router = APIRouter(prefix="/interview",tags=["面试管理"])


def _check_session_owner(session, user: UserCreateResponse):
    """
    校验会话归属：管理员可访问任意会话，普通用户只能访问 user_id 明确等于自己 id 的会话
    历史遗留的无主会话（user_id 为 None）仅管理员可访问，防止普通用户之间串数据
    """
    if session is None:
        raise HTTPException(status_code=404, detail="会话不存在")
    is_admin = getattr(user, "role", "user") == "admin"
    if is_admin:
        return
    if session.user_id != user.id:
        raise HTTPException(status_code=403, detail="无权访问该会话")


@interview_router.post("/start")
async def start_interview(
    request: StartInterviewRequest,
    user: UserCreateResponse = Depends(get_current_user),
):
    """
    开始面试（数据隔离：会话绑定当前登录用户）
    """
    session = create_session(request.job, request.company, request.total_questions, request.pass_threshold, user_id=user.id)
    # SSE Server Sent Event

    async def gen():
        yield {"data": json.dumps({"type":"session","session_id":session.session_id},ensure_ascii=False)}
        try:
            async for token in start_session(session):
                yield {"data": json.dumps({"type":"token","token":token},ensure_ascii=False)}
        except Exception as e:
            yield {"data": json.dumps({"type":"error","message":str(e)},ensure_ascii=False)}
        yield {"data": json.dumps({"type":"done"},ensure_ascii=False)}
    return EventSourceResponse(gen())


@interview_router.post("/chat/{session_id}")
async def chat_interview(
    session_id:str,
    request: ChatRequest,
    user: UserCreateResponse = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    面试对话（数据隔离 + 屏蔽词检测）
    """
    session = get_session(session_id)
    _check_session_owner(session, user)
    # SSE Server Sent Event

    async def gen():
        # 屏蔽词检测：命中后向用户发送提示，并将命中词替换为 *** 后再交给模型
        banned_words = select_all_banned_word_strings(db)
        user_message = request.user_message
        hit_words = [w for w in banned_words if w and w in user_message]
        if hit_words:
            yield {"data": json.dumps({
                "type": "warning",
                "message": f"你的发言包含屏蔽词：{'、'.join(hit_words)}，已自动屏蔽，请文明交流。",
                "words": hit_words
            }, ensure_ascii=False)}
            for w in hit_words:
                user_message = user_message.replace(w, "***")
        try:
            async for token in chat(session, user_message):
                yield {"data": json.dumps({"type":"token","token":token},ensure_ascii=False)}
        except Exception as e:
            yield {"data": json.dumps({"type":"error","message":str(e)},ensure_ascii=False)}
        yield {"data": json.dumps({"type":"done"},ensure_ascii=False)}
    return EventSourceResponse(gen())



@interview_router.post("/evaluate/{session_id}")
async def evaluate_interview(
    session_id:str,
    user: UserCreateResponse = Depends(get_current_user),
):
    """
    生成评估报告（数据隔离）
    """
    session = get_session(session_id)
    _check_session_owner(session, user)
    # SSE Server Sent Event

    async def gen():
        try:
            async for token in evaluate(session):
                yield {"data": json.dumps({"type":"token","token":token},ensure_ascii=False)}
        except Exception as e:
            yield {"data": json.dumps({"type":"error","message":str(e)},ensure_ascii=False)}
        yield {"data": json.dumps({"type":"done"},ensure_ascii=False)}
    return EventSourceResponse(gen())


# ================= 评估内容独立保存的 REST API（以 session_id 为主键，1:1对应）=================

def _domain_to_schema(ev: EvaluationDomain) -> EvaluationInfo:
    """将 domain 层的 Evaluation 转换为 API Schema"""
    return EvaluationInfo(
        evaluation_id=ev.evaluation_id,
        session_id=ev.session_id,
        content=ev.content,
        job=ev.job,
        company=ev.company,
        total_questions=ev.total_questions,
        pass_threshold=ev.pass_threshold,
        question_count=ev.question_count,
        create_time=ev.create_time,
        user_id=ev.user_id
    )


@interview_router.get("/evaluation/{session_id}", response_model=EvaluationInfo)
async def get_evaluation_by_session_id(
    session_id: str,
    user: UserCreateResponse = Depends(get_current_user),
):
    """
    根据会话ID获取对应的评估报告（数据隔离：仅本人或管理员）
    """
    # 先校验会话归属
    session = get_session(session_id)
    _check_session_owner(session, user)
    ev = get_evaluation_by_session(session_id)
    if ev is None:
        raise HTTPException(status_code=404, detail="该会话暂无评估记录")
    return _domain_to_schema(ev)


@interview_router.get("/evaluations", response_model=EvaluationListResponse)
async def list_all_evaluations(
    user: UserCreateResponse = Depends(get_current_user),
):
    """
    列出评估报告（数据隔离：普通用户仅看到自己的，管理员看到全部），按创建时间倒序
    """
    is_admin = getattr(user, "role", "user") == "admin"
    ev_list = list_evaluations(user_id=None if is_admin else user.id)
    return EvaluationListResponse(
        total=len(ev_list),
        items=[_domain_to_schema(ev) for ev in ev_list]
    )


@interview_router.delete("/evaluation/{session_id}")
async def remove_evaluation_by_session_id(
    session_id: str,
    user: UserCreateResponse = Depends(get_current_user),
):
    """
    根据会话ID删除对应的评估报告（数据隔离：仅本人或管理员）
    """
    session = get_session(session_id)
    _check_session_owner(session, user)
    ok = delete_evaluation_by_session(session_id)
    if not ok:
        raise HTTPException(status_code=404, detail="该会话暂无评估记录")
    return {"message": "评估已删除", "session_id": session_id}
