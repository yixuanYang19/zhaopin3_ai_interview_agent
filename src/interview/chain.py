from langchain_core.messages import SystemMessage,HumanMessage,AIMessage

from interview.session import InterviewSession
from milvus.generation.llm import get_llm
from milvus.retrieval.retriever import retrieve
from schema.rag_schema import AskRequest
from langchain_core.documents import Document
from interview.prompts import INTERVIEW_SYSTEM_PROMPT,EVALUATION_PROMPT
from interview.session import save_session,get_session,Evaluation,save_evaluation



def _retrieve_context(job,company):
    """
    从数据库中检索上下文

    检索只是给面试官补充岗位/公司背景，属于"锦上添花"，
    不能因为向量库不可用（Milvus Lite 连接超时、too_many_pings 等）就让整轮面试崩掉，
    所以这里逐个查询做降级：失败就当作没有检索到资料。
    """
    docs = []
    for query in (job, company):
        if not query:
            continue
        try:
            docs.extend(retrieve(question=AskRequest(question=query)))
        except Exception as e:
            print(f"[面试] 向量库检索「{query}」失败，已降级为空上下文：{e}")

    return docs

def format_context(docs:list[Document]) -> str:
    """
    格式化上下文
    """
    return "\n".join([doc.page_content for doc in docs]) if docs else "暂无相关资料，请基于通用技术知识来进行提问"

def build_message(session:InterviewSession,opening:bool) -> str:
    """
    构建面试对话消息序列， system + 历史对话
    """
    context = _retrieve_context(session.job,session.company)
    # 格式化上下文
    formatted_context = format_context(context)
    # 构建系统提示词
    system = INTERVIEW_SYSTEM_PROMPT.format(job=session.job,company=session.company,context=formatted_context)
    messages:list = [
        SystemMessage(system)
    ]
    if opening:
        messages.append(HumanMessage(content="请开始面试，先做简短开场并提出第一个问题"))
    else:
        for msg in session.messages:
            if msg["role"] == "user":
                messages.append(HumanMessage(content=msg["content"]))
            else:
                messages.append(AIMessage(content=msg["content"]))
    return messages

def format_interview_record(messages:list)->str:
    """
    格式化面试记录
    """
    lines = []
    q = 0
    for msg in messages:
        if msg["role"] == "assistant":
            q += 1
            lines.append(f"第{q}题: {msg['content']}")
        else :
            lines.append(f"第{q}题回答: {msg['content']}")
    return "\n".join(lines)


def build_evaluation_prompt(session:InterviewSession)->str:
    """
    构建评价提示词，根据面试记录进行评价，评价结果为0-100分之间
    """
    return EVALUATION_PROMPT.format(
        job=session.job,
        company=session.company,
        interview_record=format_interview_record(session.messages),
        total_questions=session.total_questions,
        pass_threshold=session.pass_threshold
    )


# ======= 面试对话
async def start_session(session:InterviewSession):
    """
    开始面试对话
    """
    llm = get_llm(streaming=True,temperature=0.6)
    full = "" #完整的回复
    async for chunk in llm.astream(build_message(session,opening=True)):
        if chunk.content:
            full += chunk.content
            yield str(chunk.content)
    session.add_message("assistant",full)
    save_session(session)

async def chat(session:InterviewSession,user_message:str):
    """
    开始面试对话
    """
    session.add_message("user",user_message)
    llm = get_llm(streaming=True,temperature=0.6)
    full = "" #完整的回复
    async for chunk in llm.astream(build_message(session,opening=False)):
        if chunk.content:
            full += chunk.content
            yield str(chunk.content)
    session.add_message("assistant",full)
    save_session(session)

# ============评估面试结果
async def evaluate(session:InterviewSession):
    """
    评估面试结果
    """
    evaluation_prompt = build_evaluation_prompt(session)
    llm = get_llm(streaming=True,temperature=0.6)
    full = "" #完整的回复
    async for chunk in llm.astream([HumanMessage(content=evaluation_prompt)]):
        if chunk.content:
            full += chunk.content
            yield str(chunk.content)
    session.evaluation = full
    save_session(session)
    # 同时保存独立的评估文件（模仿会话保存模式）
    evaluation_obj = Evaluation(
        session_id=session.session_id,
        content=full,
        job=session.job,
        company=session.company,
        total_questions=session.total_questions,
        pass_threshold=session.pass_threshold,
        question_count=session.question_count,
        user_id=session.user_id
    )
    save_evaluation(evaluation_obj)
    print(f"[评估] 会话 {session.session_id} 的评估报告已独立保存到 storage/evaluations")
    
