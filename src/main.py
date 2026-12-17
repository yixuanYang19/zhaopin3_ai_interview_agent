
from database.session import Base,engine
from fastapi import FastAPI
from fastapi.responses import HTMLResponse
from controller.user_controller import user_router,router
from controller.rag_controller import rag_router
from fastapi.middleware.cors import CORSMiddleware
from controller.job_controller import job_router
from models.JobModel import JobModel
from models.TaskModel import TaskModel
from models.BannedWordModel import BannedWordModel
from controller.interview_controller import interview_router
from controller.banned_word_controller import banned_word_router
from controller.admin_controller import admin_router
from database.migration import run_migrations
from fastapi.middleware.cors import CORSMiddleware

# 仅创建不存在的表，不删除已有数据
Base.metadata.create_all(bind=engine)

# 对已存在的表补充新增列（如 user.role）并引导首个管理员
run_migrations()

#创建服务器
app = FastAPI(title="模拟面试系统")

# 处理跨域问题
"""
跨域问题
url 完整的包含四个部分  https://www.baidu.com:443/index.html  https 协议 www.baidu.com 主机 443 端口号 index.html 路径   协议、主机、端口在一起称为源 同源就是三个都相同
浏览器本身有一个同源策略  只允许访问同源的资源   后期分享的小伙伴 ， 可以考虑分享解决跨域问题的方法
"""
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(user_router)   # 用户注册/登录接口
app.include_router(router)       # 用户管理接口（查询/修改/删除，仅管理员）
app.include_router(rag_router)   # 问问题接口
app.include_router(job_router)   # 解析岗位任务接口
app.include_router(interview_router)   # 面试会话接口
app.include_router(banned_word_router)   # 屏蔽词管理接口（仅管理员）
app.include_router(admin_router)   # 管理员后台接口（仅管理员）


@app.get("/redoc", include_in_schema=False)
async def redoc_html():
    from fastapi.openapi.docs import get_redoc_html
    return get_redoc_html(openapi_url="/openapi.json", title="模拟面试系统 - API文档")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app,host="0.0.0.0",port=8000)
