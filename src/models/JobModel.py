

from sqlalchemy import Column,Integer,String,DateTime,ForeignKey,Text
from sqlalchemy.orm import Mapped, relationship
from datetime import datetime

from database.session import Base


class JobModel(Base):
    __tablename__ = "job"
    id:int = Column(Integer,primary_key=True,autoincrement=True)
    job_name = Column(String(255),nullable=False)
    company_name = Column(String(255),nullable=False)
    address = Column(String(255),nullable=False)
    salary = Column(String(255),nullable=False)
    experience = Column(String(255),nullable=False)
    education = Column(String(255),nullable=False)
    description = Column(Text,nullable=False)
    create_time = Column(DateTime,nullable=False,default=datetime.now)

    # 添加一个外键
    task_id = Column(String(36),ForeignKey("task.id"),nullable=False)

    # 多对一的归属task
    task:Mapped["TaskModel"] = relationship("TaskModel",back_populates="jobs")
