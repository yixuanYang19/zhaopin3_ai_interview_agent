from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime
from database.session import Base


class BannedWordModel(Base):
    """
    禁言词/屏蔽词模型
    """
    __tablename__ = "banned_word"
    id = Column(Integer, primary_key=True, index=True)
    word = Column(String(100), unique=True, nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.now)
    created_by = Column(Integer, nullable=True, comment="创建该屏蔽词的管理员用户ID")
