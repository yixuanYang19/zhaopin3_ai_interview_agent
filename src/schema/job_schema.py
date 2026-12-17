from pydantic import BaseModel,Field
from datetime import datetime

class JobSchema(BaseModel):
    """
    岗位采集任务的请求参数
    """
    id:str=Field(default="",description="任务ID")
    task_name:str=Field(description="任务名称")
    keyword:str=Field(description="岗位名称")
    city:str=Field(description="城市")
    page_index:int=Field(description="页码")
    page_size:int=Field(description="每页数量")

class JobTaskStatus(BaseModel):
    """
    岗位采集任务的状态
    """
    task_id:str=Field(description="任务ID")
    status:str=Field(description="任务状态")

class JobInfo(BaseModel):
    id:int = Field(description="岗位ID")
    job_name: str = Field(description="岗位名称")
    company_name: str = Field(description="公司名称")
    address: str = Field(description="公司地址")
    salary: str = Field(description="薪资")
    experience: str = Field(description="经验")
    education: str = Field(description="学历")
    description: str = Field(description="岗位描述")
    create_time: datetime = Field(default=datetime.now)
    task_id: str = Field(description="任务ID")


class TaskJobs(BaseModel):
    task_id: str = Field(description="任务ID")
    job_infos: list[JobInfo] = Field(description="岗位列表")


class IngestJobRequest(BaseModel):
    job_ids: list[int] = Field(description="岗位ID列表")

    