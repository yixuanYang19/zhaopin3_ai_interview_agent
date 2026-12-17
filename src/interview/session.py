from pathlib import Path

from core.config import settings
import uuid
import json
from datetime import datetime

class InterviewSession:

    def __init__(self,session_id: str,job: str,company: str = "",messages = None,total_questions: int = 5,pass_threshold: int = 3,evaluation="",user_id: int = None):
        self.session_id = session_id
        self.job = job
        self.company = company
        self.total_questions = total_questions
        self.pass_threshold = pass_threshold
        self.evaluation = evaluation
        self.messages = messages or []
        self.user_id = user_id

    @property
    def question_count(self):
        """
        计算面试中问题的数量
        """
        return sum(1 for msg in self.messages if msg["role"] == "assistant")

    def add_message(self,role,content):
        """
        添加面试中的消息
        """
        self.messages.append({"role": role,"content": content})

    def to_dict(self) -> dict:
        return {
            "session_id": self.session_id,
            "job": self.job,
            "company": self.company,
            "total_questions": self.total_questions,
            "pass_threshold": self.pass_threshold,
            "evaluation": self.evaluation,
            "messages": self.messages,
            "user_id": self.user_id
        }
    @classmethod
    def from_dict(cls,d: dict) -> "InterviewSession":
        return cls(
            session_id = d["session_id"],
            job = d["job"],
            company = d["company"],
            total_questions = d["total_questions"],
            pass_threshold = d["pass_threshold"],
            evaluation = d.get("evaluation", ""),
            messages = d["messages"],
            user_id = d.get("user_id", None)
        )

def _path(session_id: str) -> Path:
    return Path(settings.SESSION_PATH) / f"{session_id}.json"


def create_session(job: str,company: str = "",total_questions: int = 5,pass_threshold: int = 3,user_id: int = None) -> InterviewSession:
    """
    创建一个面试会话
    """
    session_id = str(uuid.uuid4())
    session =  InterviewSession(session_id,job,company,total_questions=total_questions,pass_threshold=pass_threshold,user_id=user_id)
    # 保存session
    save_session(session)
    return session

def save_session(session: InterviewSession):
    """
    保存面试会话
    """
    session_dir = Path(settings.SESSION_PATH)
    session_dir.mkdir(parents=True, exist_ok=True)
    _path(session.session_id).write_text(json.dumps(session.to_dict(),ensure_ascii=False,indent=2),encoding="utf-8")

def get_session(session_id: str) -> InterviewSession:
    """
    获取面试会话
    """
    if not _path(session_id).exists():
        return None
    return InterviewSession.from_dict(json.loads(_path(session_id).read_text(encoding="utf-8")))

def list_sessions(user_id: int = None) -> list["InterviewSession"]:
    """
    列出所有面试会话。传入 user_id 时仅返回该用户的会话
    """
    session_dir = Path(settings.SESSION_PATH)
    if not session_dir.exists():
        return []
    result = []
    for p in session_dir.glob("*.json"):
        try:
            s = get_session(p.stem)
            if s is None:
                continue
            if user_id is None or s.user_id == user_id:
                result.append(s)
        except Exception:
            continue
    return result

def delete_session(session_id: str) -> None:
    """
    删除面试会话
    """
    if _path(session_id).exists():
        _path(session_id).unlink()


# ================= 面试评估保存功能（模仿会话保存模式）=================

class Evaluation:
    """
    面试评估数据结构，模仿 InterviewSession 的模式
    """
    def __init__(self,
                 session_id: str,
                 evaluation_id: str = "",
                 content: str = "",
                 job: str = "",
                 company: str = "",
                 total_questions: int = 0,
                 pass_threshold: int = 0,
                 question_count: int = 0,
                 create_time: str = "",
                 user_id: int = None):
        self.evaluation_id = evaluation_id or str(uuid.uuid4())
        self.session_id = session_id
        self.content = content
        self.job = job
        self.company = company
        self.total_questions = total_questions
        self.pass_threshold = pass_threshold
        self.question_count = question_count
        self.create_time = create_time or datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        self.user_id = user_id

    def to_dict(self) -> dict:
        return {
            "evaluation_id": self.evaluation_id,
            "session_id": self.session_id,
            "content": self.content,
            "job": self.job,
            "company": self.company,
            "total_questions": self.total_questions,
            "pass_threshold": self.pass_threshold,
            "question_count": self.question_count,
            "create_time": self.create_time,
            "user_id": self.user_id
        }

    @classmethod
    def from_dict(cls, d: dict) -> "Evaluation":
        return cls(
            evaluation_id=d["evaluation_id"],
            session_id=d["session_id"],
            content=d.get("content", ""),
            job=d.get("job", ""),
            company=d.get("company", ""),
            total_questions=d.get("total_questions", 0),
            pass_threshold=d.get("pass_threshold", 0),
            question_count=d.get("question_count", 0),
            create_time=d.get("create_time", ""),
            user_id=d.get("user_id", None)
        )


def _eval_path(evaluation_id: str) -> Path:
    return Path(settings.EVALUATION_PATH) / f"{evaluation_id}.json"


def _session_eval_link_path(session_id: str) -> Path:
    """会话与评估的映射文件：存 evaluation_id，便于按 session_id 查找"""
    return Path(settings.EVALUATION_PATH) / f"_link_{session_id}.json"


def save_evaluation(evaluation: Evaluation):
    """
    保存面试评估（模仿 save_session 的实现模式）
    - 创建目录
    - 按 evaluation_id 保存 JSON
    - 同时保存 session_id -> evaluation_id 的映射以便快速查询
    """
    eval_dir = Path(settings.EVALUATION_PATH)
    eval_dir.mkdir(parents=True, exist_ok=True)
    _eval_path(evaluation.evaluation_id).write_text(
        json.dumps(evaluation.to_dict(), ensure_ascii=False, indent=2),
        encoding="utf-8"
    )
    # 保存 session_id -> evaluation_id 的映射
    _session_eval_link_path(evaluation.session_id).write_text(
        json.dumps({"evaluation_id": evaluation.evaluation_id}, ensure_ascii=False),
        encoding="utf-8"
    )


def get_evaluation(evaluation_id: str):
    """
    根据评估ID获取评估内容（模仿 get_session）
    """
    path = _eval_path(evaluation_id)
    if not path.exists():
        return None
    return Evaluation.from_dict(json.loads(path.read_text(encoding="utf-8")))


def get_evaluation_by_session(session_id: str):
    """
    根据会话ID获取评估内容（通过映射文件快速定位）
    """
    link_path = _session_eval_link_path(session_id)
    if not link_path.exists():
        return None
    try:
        link = json.loads(link_path.read_text(encoding="utf-8"))
        return get_evaluation(link["evaluation_id"])
    except Exception:
        return None


def list_evaluations(user_id: int = None) -> list["Evaluation"]:
    """
    列出所有面试评估（模仿 list_sessions）。传入 user_id 时仅返回该用户的评估
    """
    eval_dir = Path(settings.EVALUATION_PATH)
    if not eval_dir.exists():
        return []
    result = []
    for p in eval_dir.glob("*.json"):
        # 跳过映射文件
        if p.name.startswith("_link_"):
            continue
        try:
            ev = Evaluation.from_dict(json.loads(p.read_text(encoding="utf-8")))
            if user_id is None or ev.user_id == user_id:
                result.append(ev)
        except Exception:
            continue
    # 按创建时间倒序
    result.sort(key=lambda e: e.create_time, reverse=True)
    return result


def delete_evaluation(evaluation_id: str) -> bool:
    """
    删除面试评估（模仿 delete_session），同时清理映射
    """
    ev = get_evaluation(evaluation_id)
    if ev is None:
        return False
    # 删除评估文件
    if _eval_path(evaluation_id).exists():
        _eval_path(evaluation_id).unlink()
    # 删除映射文件
    link_path = _session_eval_link_path(ev.session_id)
    if link_path.exists():
        link_path.unlink()
    return True


def delete_evaluation_by_session(session_id: str) -> bool:
    """
    根据会话ID删除对应的评估
    """
    ev = get_evaluation_by_session(session_id)
    if ev is None:
        return False
    return delete_evaluation(ev.evaluation_id)

    
