

from pathlib import Path
from fastapi import HTTPException
from langchain_core.documents import Document
from langchain_community.document_loaders import PyPDFLoader,Docx2txtLoader
from models.JobModel import JobModel
from schema.job_schema import JobInfo


SUPPORTED = {".pdf",".docx",".md",".txt"}

def load_txt(file_path:Path)->list[Document]:
    """
    加载txt文件
    """
    for enc in ("utf-8","gbk"):
        try:
            return [Document(page_content=file_path.read_text(encoding=enc),metadata={"source":str(file_path)})]
        except UnicodeDecodeError:
            continue
    raise ValueError(f"无法使用任何编码加载文件 {file_path}")


def load_document(file_path:str | Path)->list[Document]:
    """
    加载文档
    """
    #判断文件的类型，然后根据对应的加载器来进行加载操作
    path = Path(file_path)
    s = path.suffix.lower()
    if s in (".txt",".md"):
        return load_txt(path)
    if s == ".pdf":
        return PyPDFLoader(str(path)).load()
    if s == ".docx":
        return Docx2txtLoader(str(path)).load()
    raise ValueError(f"不支持的文件类型 {file_path.suffix}")

def load_directory(directory:str | Path)->list[Document]:
    """
    加载目录下的所有文件
    """
    base = Path(directory)
    if not base.exists():
        raise FileNotFoundError(f"目录不存在 {directory}")
    documents = []
    for file_path in base.rglob("*"):
        if file_path.is_file() and file_path.suffix in SUPPORTED:
            try:
                documents.extend(load_document(file_path))
            except Exception as e:
                print(f"加载文件 {file_path} 时出错: {e}")
                continue
    return documents

def load_job_documents(jobs:list[JobModel])->list[Document]:
    """
    加载岗位信息
    """
    if not jobs:
        raise HTTPException(status_code=404,detail="岗位不存在")
    documents = []
    for job in jobs:
        # 排除SQLAlchemy内部属性，只保留列字段
        job_dict = {k: v for k, v in job.__dict__.items() if not k.startswith('_')}
        job_info = JobInfo(**job_dict)
        documents.append(Document(
            page_content=job_info.model_dump_json(),
            metadata={"source": f"company_name {job.company_name}_job_name {job.job_name}_id {job.id}"}
        ))
    print(f"[loader] 加载 {len(documents)} 条岗位文档")
    return documents