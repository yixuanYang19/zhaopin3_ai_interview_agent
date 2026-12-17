from pydantic import BaseModel, Field,ConfigDict
from datetime import datetime
from typing import Optional, List



class UserCreate(BaseModel):
    """
    用户注册请求体
    """
    username:str = Field(...,description="用户名",max_length=20,min_length=2)
    password:str = Field(...,description="密码",min_length=8,max_length=20)
    email:str = Field(...,description="邮箱",min_length=5,max_length=50,pattern="^[a-zA-Z0-9]+@[a-zA-Z0-9-]+\\.[a-zA-Z0-9-.]+$")
    phone:Optional[str] = Field(None,description="手机号（选填）",min_length=11,max_length=20,pattern="^1[3-9]\\d{9}$")


class AdminUserCreate(BaseModel):
    """
    管理员新增用户请求体（可指定角色）
    """
    username:str = Field(...,description="用户名",max_length=20,min_length=2)
    password:str = Field(...,description="密码",min_length=8,max_length=20)
    email:str = Field(...,description="邮箱",min_length=5,max_length=50,pattern="^[a-zA-Z0-9]+@[a-zA-Z0-9-]+\\.[a-zA-Z0-9-.]+$")
    phone:Optional[str] = Field(None,description="手机号（选填）",min_length=11,max_length=20,pattern="^1[3-9]\\d{9}$")
    role:str = Field("user",description="角色：admin/user")


class UserCreateResponse(BaseModel):
    """
    用户注册响应体
    """
    model_config = ConfigDict(from_attributes=True)
    id:int = Field(...,description="用户ID")
    username:str = Field(...,description="用户名")
    email:str = Field(...,description="邮箱")
    phone:Optional[str] = Field(None,description="手机号")
    created_at:datetime = Field(...,description="创建时间")
    updated_at:datetime = Field(...,description="更新时间")
    is_active:bool = Field(...,description="是否激活")
    role:str = Field("user",description="角色：admin/user")


class UserUpdate(BaseModel):
    """
    用户更新请求体（所有字段可选，只传需要修改的字段）
    """
    username:Optional[str] = Field(None,description="用户名",max_length=20,min_length=2)
    email:Optional[str] = Field(None,description="邮箱",min_length=5,max_length=50,pattern="^[a-zA-Z0-9]+@[a-zA-Z0-9-]+\\.[a-zA-Z0-9-.]+$")
    phone:Optional[str] = Field(None,description="手机号",min_length=11,max_length=20,pattern="^1[3-9]\\d{9}$")
    is_active:Optional[bool] = Field(None,description="是否激活")
    role:Optional[str] = Field(None,description="角色：admin/user")


class UserLogin(BaseModel):
    """
    用户登录请求体
    """
    username:str = Field(...,description="用户名",max_length=20,min_length=2)
    password:str = Field(...,description="密码",min_length=8,max_length=20)

class LoginResponse(BaseModel):
    """
    用户登录响应体
    """
    access_token:str = Field(...,description="登录凭证")
    refresh_token:str = Field(...,description="刷新凭证")
    token_type:str = Field("be",description="凭证类型")


class MessageResponse(BaseModel):
    """
    通用消息响应体
    """
    message:str = Field(...,description="操作结果消息")


class SendCodeRequest(BaseModel):
    """
    发送验证码请求体（仅支持邮箱方式）
    """
    username:str = Field(...,description="用户名",max_length=20,min_length=2)
    method:str = Field("email",description="验证方式: email")


class CodeLoginRequest(BaseModel):
    """
    验证码登录请求体（用户名+邮箱验证码，二选一登录方式之一）
    """
    username:str = Field(...,description="用户名",max_length=20,min_length=2)
    code:str = Field(...,description="验证码",min_length=6,max_length=6)


