from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict
class Setting(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")
    # 大语言模型
    CHAT_MODEL:str = Field(...,alias="CHAT_MODEL", description="大语言模型的名称")
    CHAT_BASE_URL:str = Field(...,alias="CHAT_BASE_URL", description="大语言模型的API地址")
    CHAT_API_KEY:str = Field(...,alias="CHAT_API_KEY", description="大语言模型的API密钥")

    # 嵌入模型
    EMBEDDING_MODEL:str = Field(...,alias="EMBEDDING_MODEL", description="嵌入模型的名称")
    EMBEDDING_BASE_URL:str = Field(...,alias="EMBEDDING_BASE_URL", description="嵌入模型的API地址")
    EMBEDDING_API_KEY:str = Field(...,alias="EMBEDDING_API_KEY", description="嵌入模型的API密钥")

    #重排模型
    RERANK_MODEL:str = Field(...,alias="RERANK_MODEL", description="重排模型的名称")
    RERANK_BASE_URL:str = Field(...,alias="RERANK_BASE_URL", description="重排模型的API地址")
    RERANK_API_KEY:str = Field(...,alias="RERANK_API_KEY", description="重排模型的API密钥")

    # BM25缓存路径配置
    BM25_CACHE_PATH:str = Field(...,alias="BM25_CACHE_PATH", description="BM25缓存路径")

    # 向量库的配置（注意：.env 里这个键不能叫 MILVUS_URI，pymilvus 自己会读该变量并拒绝本地文件路径）
    MILVUS_URI:str = Field(...,alias="VECTOR_STORE_URI", description="向量库的URI（http://host:19530 或本地 ./xxx.db）")
    MILVUS_COLLECTION:str = Field(...,alias="MILVUS_COLLECTION", description="向量库的集合名称")
    TOP_K:int = Field(5,alias="TOP_K", description="搜索返回的TopK")

    # 关系型数据库的配置
    MYSQL_HOST:str = Field(...,alias="MYSQL_HOST", description="MySQL数据库主机地址")
    MYSQL_PORT:int = Field(3307,alias="MYSQL_PORT", description="MySQL数据库端口号")
    MYSQL_USER:str = Field(...,alias="MYSQL_USER", description="MySQL数据库用户名")
    MYSQL_PASSWORD:str = Field(...,alias="MYSQL_PASSWORD", description="MySQL数据库密码")
    MYSQL_DATABASE:str = Field(...,alias="MYSQL_DATABASE", description="MySQL数据库名称")
    MYSQL_CHARSET:str = Field("utf8mb4",alias="MYSQL_CHARSET", description="MySQL数据库字符集")
    MYSQL_POOL_SIZE:int = Field(10,alias="MYSQL_POOL_SIZE", description="MySQL数据库连接池大小")
    MYSQL_POOL_MAX_OVERFLOW:int = Field(20,alias="MYSQL_POOL_MAX_OVERFLOW", description="MySQL数据库连接池最大溢出数")


    #  token
    JWT_SECRET_KEY:str = Field(...,alias="JWT_SECRET_KEY", description="JWT密钥")
    JWT_ALGORITHM:str = Field(...,alias="JWT_ALGORITHM", description="JWT算法")
    ACCESS_TOKEN_EXPIRE_MINUTES:int = Field(30,alias="ACCESS_TOKEN_EXPIRE_MINUTES", description="访问令牌过期时间（分钟）")
    REFRESH_TOKEN_EXPIRE_DAYS:int = Field(1,alias="REFRESH_TOKEN_EXPIRE_DAYS", description="刷新令牌过期时间（天）")
    ACCESS_TOKEN_EXPIRE_WEEKS:int = Field(1, alias="ACCESS_TOKEN_EXPIRE_WEEKS", description="访问令牌过期周数")

    # QQ邮箱 SMTP 配置
    QQ_EMAIL_ADDRESS:str = Field(...,alias="QQ_EMAIL_ADDRESS", description="QQ邮箱地址")
    QQ_EMAIL_AUTH_CODE:str = Field(...,alias="QQ_EMAIL_AUTH_CODE", description="QQ邮箱SMTP授权码")

    # 阿里云短信配置
    ALIYUN_SMS_ACCESS_KEY_ID:str = Field(...,alias="ALIYUN_SMS_ACCESS_KEY_ID", description="阿里云AccessKey ID")
    ALIYUN_SMS_ACCESS_KEY_SECRET:str = Field(...,alias="ALIYUN_SMS_ACCESS_KEY_SECRET", description="阿里云AccessKey Secret")
    ALIYUN_SMS_SIGN_NAME:str = Field(...,alias="ALIYUN_SMS_SIGN_NAME", description="阿里云短信签名名称")
    ALIYUN_SMS_TEMPLATE_CODE:str = Field(...,alias="ALIYUN_SMS_TEMPLATE_CODE", description="阿里云短信模板编号")
    ALIYUN_SMS_PHONE:str = Field(...,alias="ALIYUN_SMS_PHONE", description="接收短信的手机号")

    # 文档上传路径
    UPLOAD_PATH:str = Field(...,alias="UPLOAD_PATH", description="文档上传保存路径")

    # 面试会话保存路径
    SESSION_PATH:str = Field(...,alias="SESSION_PATH", description="面试会话保存路径")

    # 面试评估保存路径
    EVALUATION_PATH:str = Field(...,alias="EVALUATION_PATH", description="面试评估保存路径")

    #  智联招聘接口的配置
    MmEwMD:str = Field(...,alias="MmEwMD", description="智联招聘参数")
    c1K5tw0w6_:str = Field(...,alias="c1K5tw0w6_", description="智联招聘参数")

    #线程池的配置
    MAX_WORKERS:int = Field(10,alias="MAX_WORKERS", description="线程池的最大线程数")


    @property
    def DATABASE_URI(self) -> str:
        return f"mysql+pymysql://{self.MYSQL_USER}:{self.MYSQL_PASSWORD}@{self.MYSQL_HOST}:{self.MYSQL_PORT}/{self.MYSQL_DATABASE}?charset={self.MYSQL_CHARSET}"

# 初始化一个对象出来，方便使用
settings = Setting()
