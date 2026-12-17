from fastapi import HTTPException
from models.TaskModel import TaskModel
from schema.job_schema import JobSchema,JobTaskStatus,TaskJobs,JobInfo,IngestJobRequest
from utils.thread_pool_task import thread_pool_util
from database.session import Session
from dao.job_dao import add_task_model, batch_add_jobs, get_task_by_id, update_task_model,get_task_jobs_by_task_id,get_jobs_by_ids
from utils.JobSpider import job_spider
from milvus.ingestion.loader import load_job_documents
from milvus.ingestion.pipeline import ingest_documents

def get_task_jobs(task_id: str,db: Session) -> TaskJobs:
    """
    根据任务ID去查询job列表
    """
    task = get_task_by_id(task_id, db)
    if not task:
        raise HTTPException(status_code=404,detail="任务不存在")
    jobs = get_task_jobs_by_task_id(task_id,db)
    if not jobs:
        return TaskJobs(task_id=task_id,job_infos=[])
    jobinfos = []
    for job in jobs:
        jobinfos.append(JobInfo(id=job.id,job_name=job.job_name,company_name=job.company_name,address=job.address,salary=job.salary,experience=job.experience,education=job.education,description=job.description,create_time=job.create_time,task_id=job.task_id))
    return TaskJobs(task_id=task_id,job_infos=jobinfos)


def get_task_status(task_id: str,db: Session) -> JobTaskStatus:
    """
    根据任务ID查询任务状态
    """
    task = get_task_by_id(task_id, db)
    if not task:
        raise HTTPException(status_code=404,detail="任务不存在")
    return JobTaskStatus(task_id=task.id, status=task.task_status)


def _crawl_and_save_jobs(job:JobSchema) -> None:
    """
    在线程池中执行：爬取岗位数据并存库，然后自动入库到Milvus向量库，更新任务状态
    """
    db = Session()
    try:
        print(f"[爬虫] 开始爬取: keyword={job.keyword}, city={job.city}")
        jobs = job_spider.parse_job(job.keyword, job.city, job.page_index, job.page_size)
        print(f"[爬虫] 爬取到 {len(jobs)} 条岗位数据")

        if not jobs:
            print(f"[爬虫] 警告：爬取结果为空，智联招聘API的token可能已过期")
            task = get_task_by_id(job.id, db)
            if task:
                task.task_status = "failed"
                update_task_model(task, db)
            return

        # 设置每一个job的task_id
        for item in jobs:
            item.task_id = job.id
        # 存储jobs到数据库
        batch_add_jobs(jobs, db)
        print(f"[爬虫] 已保存 {len(jobs)} 条岗位到数据库")

        # 自动入库到Milvus向量库
        try:
            job_ids = [j.id for j in jobs]
            milvus_jobs = get_jobs_by_ids(job_ids, db)
            documents = load_job_documents(milvus_jobs)
            ingest_documents(documents)
            print(f"[Milvus] 成功入库 {len(documents)} 条文档到集合 zhao_pin34")
        except Exception as ve:
            print(f"[Milvus] 警告：向量库入库失败: {ve}")

        #更新任务状态为完成
        task = get_task_by_id(job.id, db)
        if task:
            task.task_status = "completed"
            update_task_model(task, db)
            print(f"[任务] 任务 {job.id} 已完成")
    except Exception as e:
        print(f"[错误] _crawl_and_save_jobs 异常: {e}")
        import traceback
        traceback.print_exc()
        task = get_task_by_id(job.id, db)
        if task:
            task.task_status = "failed"
            update_task_model(task, db)
    finally:
        db.close()


def submit_job_task(job:JobSchema) -> str:
    """
    同步创建任务记录，异步爬取岗位数据
    """
    db = Session()
    try:
        task_model = TaskModel()
        task_model.id = job.id
        task_model.task_name = job.task_name
        task_model.keyword = job.keyword
        task_model.city = job.city
        task_model.page = job.page_index
        task_model.page_size = job.page_size
        task_model.task_status = "pending"
        add_task_model(task_model, db)
    finally:
        db.close()

    # 提交爬取任务到线程池
    thread_pool_util.submit_task(_crawl_and_save_jobs, job)


def _ingest_jobs_async(job_ids: IngestJobRequest) -> dict:
    """
    异步执行岗位信息入库到向量库
    """
    db = Session()
    try:
        jobs = get_jobs_by_ids(job_ids.job_ids, db)
        if not jobs:
            raise HTTPException(status_code=404,detail="岗位不存在")
        documents = load_job_documents(jobs)
        result = ingest_documents(documents)
        return result
    except Exception as e:
        print(f"Error in _ingest_jobs_async: {e}")
        raise e
    finally:
        db.close()


def ingest_jobs_service(job_ids: IngestJobRequest,db: Session) -> dict:
    """
    把岗位信息入库到向量库中（异步线程池执行）
    """
    thread_pool_util.submit_task(_ingest_jobs_async, job_ids)
    return {"status": "pending", "message": "岗位信息采集已提交，正在后台处理"}
