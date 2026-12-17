from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from core.config import settings
# 从环境变量中获取数据库配置


# 创建引擎
engine = create_engine(
   settings.DATABASE_URI,
   max_overflow=settings.MYSQL_POOL_MAX_OVERFLOW,
   pool_size=settings.MYSQL_POOL_SIZE,
   pool_pre_ping=True,
   pool_recycle=3600,
   echo=True,
   connect_args={"charset": settings.MYSQL_CHARSET}
)
# 创建会话
Session = sessionmaker(autocommit=False, autoflush=False, bind=engine)
# 添加Base 对象
Base = declarative_base()

# 获取数据库会话
def get_db():
    db = Session()
    try:
        yield db
    finally:
        db.close()