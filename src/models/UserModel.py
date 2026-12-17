from sqlalchemy import Column, Integer, String, DateTime, Boolean
from core.config import settings
from database.session import Base
from datetime import datetime

class UserModel(Base):
    """
    用户模型
    """
    __tablename__ = "user"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(20), unique=True, index=True,nullable=False)
    password = Column(String(255), nullable=False)
    email = Column(String(50), index=True)
    phone = Column(String(20), index=True)
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)
    is_active = Column(Boolean, default=True)
    # 角色字段：admin 管理员 / user 普通用户
    role = Column(String(20), default="user", nullable=False)
