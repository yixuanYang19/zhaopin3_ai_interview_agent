from fastapi import APIRouter, HTTPException,Depends
from schema.job_schema import JobTaskStatus, JobSchema,TaskJobs,IngestJobRequest
import uuid
from service.job_service import submit_job_task,get_task_jobs,ingest_jobs_service,get_task_status
from database.session import Session,get_db



job_router = APIRouter(prefix="/job",tags=["面试信息中心"])


@job_router.post("/create_task",response_model=JobTaskStatus)
async def create_job_task(job_schema: JobSchema):
    """
    创建岗位采集任务
    """
    if not job_schema.keyword:
        raise HTTPException(status_code=400,detail="岗位名称不能为空")
    if not job_schema.id:
        job_schema.id = str(uuid.uuid4())
    # 提交岗位采集的任务
    submit_job_task(job_schema)
    return JobTaskStatus(task_id=job_schema.id, status="pending")

# 根据任务ID去查询任务的状态   path参数
@job_router.get("/status/{task_id}",response_model=JobTaskStatus)
async def get_job_task_status(task_id: str,db: Session = Depends(get_db)):
    """
    根据任务ID去查询任务的状态
    """
    job_task_status = get_task_status(task_id,db)
    if not job_task_status:
        raise HTTPException(status_code=404,detail="任务不存在")
    return job_task_status

# 根据任务ID去查询任务的状态   query参数
@job_router.get("/jobs/{task_id}",response_model=TaskJobs)
async def get_jobs_by_task_id(task_id: str,db: Session = Depends(get_db)):
    """
    根据任务ID去查询任务的岗位列表
    """
    task_jobs = get_task_jobs(task_id,db)
    if not task_jobs:
        raise HTTPException(status_code=404,detail="任务不存在")
    return task_jobs

@job_router.post("/ingest_jobs",response_model=dict)
async def ingest_jobs(job_ids: IngestJobRequest,db: Session = Depends(get_db)):
    """
    收集岗位信息
    """
    if not job_ids or not job_ids.job_ids:
        raise HTTPException(status_code=400,detail="岗位ID列表不能为空")
    # 这里入库理论上可以使用线程池
    result = ingest_jobs_service(job_ids,db)
    if not result:
        raise HTTPException(status_code=500,detail="岗位信息采集失败")
    return result