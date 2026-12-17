from sqlalchemy import Column,Integer,String,DateTime
from datetime import datetime
from database.session import Base
from sqlalchemy.orm import Mapped, relationship
class TaskModel(Base):
    __tablename__ = "task"
    id:str = Column(String(36),primary_key=True)
    task_name = Column(String(255),nullable=False)
    keyword = Column(String(255),nullable=False)
    city = Column(String(255),nullable=False)
    page = Column(Integer,nullable=False)
    page_size = Column(Integer,nullable=False)
    task_status = Column(String(255),nullable=False)
    create_time = Column(DateTime,nullable=False,default=datetime.now)
    update_time = Column(DateTime,nullable=False,default=datetime.now)

    # 多对多的归属job
    jobs:Mapped[list["JobModel"]] = relationship("JobModel",back_populates="task")