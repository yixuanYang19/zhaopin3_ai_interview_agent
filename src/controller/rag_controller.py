from pathlib import Path

from fastapi import APIRouter, File, UploadFile,HTTPException

from milvus.ingestion.loader import SUPPORTED
from milvus.ingestion.pipeline import ingest_documents, ingest_file
from schema.rag_schema import AskRequest,AskResponse,IngestResponse
from service.rag_service import ask_question
from core.config import settings



rag_router = APIRouter(prefix="/rag",tags=["rag中心"])

@rag_router.post("/ask",response_model=AskResponse)
def ask(question:AskRequest):
    """
    问问题
    """
    return ask_question(question)

@rag_router.post("/upload",response_model=IngestResponse)
async def upload_document(file:UploadFile = File(...)):
    """
    上传文档
    :param file: 文档文件
    :return: 上传结果
    """
    # 获取文件的名字
    filename = file.filename
    suffix = "." + filename.split(".")[-1]
    if suffix not in SUPPORTED:
        raise HTTPException(status_code=400,detail="文件格式不支持")
    save_path = Path(settings.UPLOAD_PATH) / filename
    # 保存文件
    save_path.write_bytes(await file.read())
    # 入库向量库
    try:
        result = ingest_file(save_path)
        return IngestResponse(message="上传成功",documents=result["documents"],chunks=result["chunks"])
    except Exception as e:
        return IngestResponse(message=f"上传失败:{str(e)}",documents=0,chunks=0)
    