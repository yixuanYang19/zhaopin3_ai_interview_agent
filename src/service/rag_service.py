from schema.rag_schema import AskRequest,AskResponse

from milvus.generation.chain import answer



def ask_question(request:AskRequest)->AskResponse:
    """
    问问题
    """
    response = answer(request)
    # 解构response
    return AskResponse(**response)
    
    