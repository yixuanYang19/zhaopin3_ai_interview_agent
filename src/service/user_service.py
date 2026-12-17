#用户层

from models.UserModel import UserModel
from models.RefreshTokenModel import RefreshTokenModel
from schema.user_schema import UserCreate,UserLogin,LoginResponse,UserUpdate,UserCreateResponse,MessageResponse,SendCodeRequest,CodeLoginRequest,AdminUserCreate
from database.session import Session
from dao.user_dao import select_user_by_username,insert_user,save_refresh_token,select_user_by_id,select_all_users,update_user_by_id,delete_user_by_id
from fastapi import HTTPException
from core.security import get_password_hash,verify_password,create_access_token,create_refresh_token
from datetime import datetime
from utils.code_store import generate_code, save_code, verify_code
from utils.email_utils import send_verification_email
from utils.sms_utils import send_verification_sms


def user_register(user:UserCreate,db:Session)->UserCreateResponse:
    """
    用户注册
    """
    # 检查用户名是否存在
    existing_user = select_user_by_username(user.username,db)
    if existing_user:
        """
        关于响应状态码 1xx 请求需要更多的数据才可以完成  2xx 成功 200   3xx 请求资源被转移了 4xx  客户端请求错误  5xx  服务器错误
        """
        raise HTTPException(status_code=400,detail="用户名已存在")
    
    #创建一个用户 
    hash_pwd = get_password_hash(user.password)
    new_user = UserModel(
        username=user.username,
        password=hash_pwd,
        email=user.email,
        phone=user.phone if user.phone else None,
        created_at=datetime.now(),
        is_active=True
    )
    #将数据存入数据库
    inserted_user = insert_user(new_user,db)
    if not inserted_user:
        raise HTTPException(status_code=500,detail=f"用户注册失败：数据库操作异常")
    
    # 把userModel转换为usercreateresponse响应给用户
    return UserCreateResponse(
        id=inserted_user.id,
        username=inserted_user.username,
        email=inserted_user.email,
        phone=inserted_user.phone,
        created_at=inserted_user.created_at,
        updated_at=inserted_user.updated_at,
        is_active=inserted_user.is_active,
        role=getattr(inserted_user, "role", "user") or "user"
    )


def admin_create_user(user:AdminUserCreate,db:Session)->UserCreateResponse:
    """
    管理员新增用户（可指定角色）
    """
    existing_user = select_user_by_username(user.username,db)
    if existing_user:
        raise HTTPException(status_code=400,detail="用户名已存在")

    hash_pwd = get_password_hash(user.password)
    role = user.role if user.role in ("admin","user") else "user"
    new_user = UserModel(
        username=user.username,
        password=hash_pwd,
        email=user.email,
        phone=user.phone if user.phone else None,
        created_at=datetime.now(),
        is_active=True,
        role=role
    )
    inserted_user = insert_user(new_user,db)
    if not inserted_user:
        raise HTTPException(status_code=500,detail="用户创建失败：数据库操作异常")

    return UserCreateResponse(
        id=inserted_user.id,
        username=inserted_user.username,
        email=inserted_user.email,
        phone=inserted_user.phone,
        created_at=inserted_user.created_at,
        updated_at=inserted_user.updated_at,
        is_active=inserted_user.is_active,
        role=getattr(inserted_user, "role", "user") or "user"
    )


def user_login(user:UserLogin,db:Session)->LoginResponse:
    """
    用户登录
    """
    #先根据用户名去查询用户数据
    user_info = select_user_by_username(user.username,db)
    if not user_info:
        raise HTTPException(status_code=400,detail="账号或密码错误")
    # 检查密码是否正确
    if not verify_password(user.password,user_info.password):
        raise HTTPException(status_code=400,detail="账号或密码错误")
    # 账号和密码都正确了
    #生成两个令牌
    access_token = create_access_token(user_info.username)
    refresh_token,expires_delta = create_refresh_token(user_info.username)

    # 保存一下刷新token到数据库
    refreshTokenModel = RefreshTokenModel(
        uid=user_info.id,
        refresh_token=refresh_token,
        expires=expires_delta,
        created_at=datetime.now()
    )
    save_refresh_token(refreshTokenModel,db)
    return LoginResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer"
    )


# ==================== 以下为用户 CRUD 接口 ====================


def get_user_by_id(user_id:int,db:Session)->UserCreateResponse:
    """
    根据ID查询单个用户
    """
    user = select_user_by_id(user_id,db)
    if not user:
        raise HTTPException(status_code=404,detail=f"用户ID {user_id} 不存在")
    return UserCreateResponse(
        id=user.id,
        username=user.username,
        email=user.email,
        phone=user.phone,
        created_at=user.created_at,
        updated_at=user.updated_at,
        is_active=user.is_active,
        role=getattr(user, "role", "user") or "user"
    )


def get_all_users(db:Session,skip:int=0,limit:int=100)->list[UserCreateResponse]:
    """
    查询多条用户列表
    """
    users = select_all_users(db,skip=skip,limit=limit)
    return [
        UserCreateResponse(
            id=u.id,
            username=u.username,
            email=u.email,
            phone=u.phone,
            created_at=u.created_at,
            updated_at=u.updated_at,
            is_active=u.is_active,
            role=getattr(u, "role", "user") or "user"
        )
        for u in users
    ]


def update_user_by_id_service(user_id:int,user_update:UserUpdate,db:Session)->UserCreateResponse:
    """
    根据ID修改用户信息
    """
    # 检查用户名唯一性（如果修改了用户名）
    if user_update.username is not None:
        existing_user = select_user_by_username(user_update.username,db)
        if existing_user and existing_user.id != user_id:
            raise HTTPException(status_code=400,detail="该用户名已被其他用户使用")

    # 构建更新数据字典
    update_data = user_update.model_dump(exclude_unset=True)
    if not update_data:
        raise HTTPException(status_code=400,detail="没有需要更新的字段")

    updated_user = update_user_by_id(user_id,update_data,db)
    if not updated_user:
        raise HTTPException(status_code=404,detail=f"用户ID {user_id} 不存在")

    return UserCreateResponse(
        id=updated_user.id,
        username=updated_user.username,
        email=updated_user.email,
        phone=updated_user.phone,
        created_at=updated_user.created_at,
        updated_at=updated_user.updated_at,
        is_active=updated_user.is_active,
        role=getattr(updated_user, "role", "user") or "user"
    )


def delete_user_by_id_service(user_id:int,db:Session)->MessageResponse:
    """
    根据ID删除用户（注销用户）
    """
    success = delete_user_by_id(user_id,db)
    if not success:
        raise HTTPException(status_code=404,detail=f"用户ID {user_id} 不存在")
    return MessageResponse(message=f"用户ID {user_id} 已成功删除")


# ==================== 以下为验证码登录接口 ====================


def send_verification_code(req:SendCodeRequest,db:Session)->MessageResponse:
    """
    发送邮箱验证码
    """
    # 1. 验证用户是否存在
    user = select_user_by_username(req.username, db)
    if not user:
        raise HTTPException(status_code=400, detail="用户不存在")

    # 2. 生成6位验证码
    code = generate_code()

    # 3. 发送验证码（仅支持邮箱方式）
    method = req.method or "email"
    if method == "email":
        if not user.email:
            raise HTTPException(status_code=400, detail="该用户未绑定邮箱")
        try:
            send_verification_email(user.email, code)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"邮件发送失败: {e}")
    else:
        raise HTTPException(status_code=400, detail="当前仅支持邮箱验证码登录")

    # 4. 保存验证码到内存（5分钟过期）
    save_code(req.username, code)

    # 在服务器日志中打印验证码，方便调试
    import logging
    logger = logging.getLogger(__name__)
    logger.warning(f"[验证码] 用户 {req.username} 的验证码: {code}")
    print(f"[验证码] 用户 {req.username} 的验证码: {code}")

    return MessageResponse(message="验证码已通过邮箱发送，请查收")


def user_login_with_code(req:CodeLoginRequest,db:Session)->LoginResponse:
    """
    纯验证码登录（用户名 + 邮箱验证码，二选一登录方式）
    """
    # 1. 验证用户是否存在
    user_info = select_user_by_username(req.username, db)
    if not user_info:
        raise HTTPException(status_code=400, detail="用户名不存在")

    # 2. 验证验证码
    if not verify_code(req.username, req.code):
        raise HTTPException(status_code=400, detail="验证码错误或已过期")

    # 3. 验证通过，生成令牌
    access_token = create_access_token(user_info.username)
    refresh_token, expires_delta = create_refresh_token(user_info.username)

    # 4. 保存刷新token到数据库
    refreshTokenModel = RefreshTokenModel(
        uid=user_info.id,
        refresh_token=refresh_token,
        expires=expires_delta,
        created_at=datetime.now()
    )
    save_refresh_token(refreshTokenModel, db)

    return LoginResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer"
    )


