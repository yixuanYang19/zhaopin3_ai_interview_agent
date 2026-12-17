from pydantic import BaseModel, Field
class StartInterviewRequest(BaseModel):
    """
    开始面试请求
    """
    job: str = Field(description="岗位名称")
    company: str = Field(default="",description="公司名称")
    total_questions: int = Field(description="面试问题总数",default=5,ge=1,le=20)
    pass_threshold: int = Field(description="面试通过阈值",default=3,ge=1,le=20)


class ChatRequest(BaseModel):
    """
    开始面试对话请求
    """
    user_message: str = Field(description="用户消息")


class EvaluationInfo(BaseModel):
    """
    评估内容基本信息（对应 session.py 的 Evaluation 数据结构）
    """
    evaluation_id: str = Field(description="评估ID")
    session_id: str = Field(description="关联的会话ID")
    content: str = Field(description="评估报告正文")
    job: str = Field(default="", description="岗位名称")
    company: str = Field(default="", description="公司名称")
    total_questions: int = Field(default=0, description="总题数")
    pass_threshold: int = Field(default=0, description="通过阈值")
    question_count: int = Field(default=0, description="实际问题数量")
    create_time: str = Field(default="", description="创建时间")
    user_id: int | None = Field(default=None, description="所属用户ID")


class EvaluationListResponse(BaseModel):
    """
    评估列表响应
    """
    total: int = Field(description="总数")
    items: list[EvaluationInfo] = Field(description="评估列表")