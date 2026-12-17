#添加任务模型
from models.JobModel import JobModel
from models.TaskModel import TaskModel
from database.session import Session

def add_task_model(task_model:TaskModel,db:Session) -> TaskModel:
    """
    添加任务模型
    """
    try:
        db.add(task_model)
        db.commit()
        return task_model
    except Exception as e:
        print(e)
        db.rollback()
        raise e


def update_task_model(task_model:TaskModel,db:Session) -> TaskModel:
    """
    更新任务模型
    """
    try:
        db.merge(task_model)
        db.commit()
        db.refresh(task_model)
        return task_model
    except Exception as e:
        db.rollback()
        raise e

def get_task_by_id(task_id:str,db:Session) -> TaskModel:
    """
    根据任务ID获取任务模型
    """
    try:
        return db.query(TaskModel).filter(TaskModel.id == task_id).first()
    except Exception as e:
        db.rollback()
        raise e

def batch_add_jobs(jobs:list[JobModel],db:Session) :
    """
    批量添加任务
    """
    

    try:
        db.add_all(jobs)
        db.commit()
        # refresh 只能作用于单个对象，如果是list会报错

        for job in jobs:
            db.refresh(job)
        return jobs
    except Exception as e:
        db.rollback()
        raise e

def get_jobs_by_ids(job_ids:list[int],db:Session) -> list[JobModel]:
    """
    根据岗位ID列表获取岗位模型
    """
    try:
        return db.query(JobModel).filter(JobModel.id.in_(job_ids)).all()
    except Exception as e:
        db.rollback()
        raise e

def get_task_jobs_by_task_id(task_id:str,db:Session) -> list[JobModel]:
    """
    根据任务ID获取该任务下的所有岗位
    """
    try:
        return db.query(JobModel).filter(JobModel.task_id == task_id).all()
    except Exception as e:
        db.rollback()
        raise e