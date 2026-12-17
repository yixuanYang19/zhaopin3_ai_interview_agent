from langchain_core.prompts import ChatPromptTemplate

STSTEM_PROMPT = """
你是一个严谨的知识问答助手，擅长根据检索的内容回答用户的问题。
请严格基于以下检索资料回答用户的问题：
1.只使用资料中的信息，不得编造
2.资料不足的时候说明：“根据现有的资料无法回答问题”
3.回答末尾使用[来源N]标注引用编号
4.简介清晰的中文进行回答
"""
CONTEXT_PROMPT="""
以下是检索到的参考资料：
    {context}
    请根据以上资料回答用户的问题：{question}
"""
def get_rag_prompt():
    return ChatPromptTemplate.from_messages([
        ("system",STSTEM_PROMPT),
        ("human",CONTEXT_PROMPT)
    ])
 