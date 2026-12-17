from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey

from database.session import Base

class RefreshTokenModel(Base):
    """
    刷新令牌模型
    数据库设计的三大范式： 
    第一范式： 每个字段都是不可再分的原子值
    第二范式： 每个非主键字段都依赖于主键
    第三范式： 每个非主键字段都依赖于主键，不能依赖于其他非主键字段
    """
    __tablename__ = "refresh_tokens"
    id = Column(Integer, primary_key=True, index=True)
    uid = Column(Integer, index=True)
    refresh_token = Column(String(255), index=True)
    created_at = Column(DateTime, default=datetime.now)
    expires = Column(DateTime, default=datetime.now)