from fastapi import Header,HTTPException,Depends
from passlib.context import CryptContext
from datetime import timedelta,datetime,timezone
from jose import JWTError, jwt
from core.config import settings
from database.session import Session,get_db
from models.UserModel import UserModel
from dao.user_dao import select_user_by_username
from schema.user_schema import UserCreateResponse

pwd_context = CryptContext(schemes=["pbkdf2_sha256","bcrypt"], deprecated="auto")


def get_password_hash(password:str):
    """
    获取密码的哈希值
    :param password: 密码
    :return: 密码的哈希值
    """
    return pwd_context.hash(password)

def verify_password(plain_password:str,hashed_password:str):
    """
    验证密码是否正确
    :param plain_password: 明文密码
    :param hashed_password: 哈希后的密码
    :return: 如果密码正确则返回True，否则返回False
    """
    return pwd_context.verify(plain_password,hashed_password)

def create_access_token(username:str,expires_delta:timedelta  = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)):
    """
    创建访问令牌
    :param data: 包含要编码的数据的字典
    :param expires_delta: 过期时间
    :return: 访问令牌
    """
    expires_delta = datetime.now(timezone.utc) + expires_delta
    payload = {
        "sub":username,
        "exp":expires_delta,
        "type":"access_token"
    }
    return jwt.encode(payload,settings.JWT_SECRET_KEY,algorithm=settings.JWT_ALGORITHM)

def create_refresh_token(username:str,expires_delta:timedelta  = timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)):
    """
    创建刷新令牌
    :param data: 包含要编码的数据的字典
    :param expires_delta: 过期时间
    :return: 刷新令牌
    """
    expires_delta = datetime.now(timezone.utc) + expires_delta
    payload = {
        "sub":username,
        "exp":expires_delta,
        "type":"refresh_token"
    }
    return jwt.encode(payload,settings.JWT_SECRET_KEY,algorithm=settings.JWT_ALGORITHM),expires_delta



def get_token_from_header(authorization:str | None = Header(...)):
    """
    从请求头中获取令牌
    :param authorization: 请求头中的Authorization字段  bearer xxxxxxxxx
    :return: 令牌
    """
    if not authorization:
        raise HTTPException(status_code=401,detail="未提供令牌")
    parts = authorization.split(" ")
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(status_code=401,detail="令牌格式错误")
    return parts[1]

def get_current_user(token:str = Depends(get_token_from_header),db:Session = Depends(get_db)):
    """
    获取当前用户
    :param token: 令牌
    :return: 当前用户
    """
    try:
        payload = jwt.decode(token,settings.JWT_SECRET_KEY,algorithms=[settings.JWT_ALGORITHM])
        username = payload.get("sub")
        token_type = payload.get("type")
        expires = payload.get("exp")
        if token_type != "access_token":
            raise HTTPException(status_code=401,detail="无效的令牌")
        if username is None:
            raise HTTPException(status_code=401,detail="无效的令牌")
    except JWTError:
        raise HTTPException(status_code=401,detail="无效的令牌")
    #根据用户名查询用户信息
    user = select_user_by_username(username,db)
    if user is None:
        raise HTTPException(status_code=401,detail="用户不存在")
    # 转换类型
    current_user = UserCreateResponse(
        id=user.id,
        username=user.username,
        email=user.email,
        created_at=user.created_at,
        updated_at=user.updated_at,
        is_active=user.is_active,
        role=getattr(user, "role", "user") or "user"
    )
    return current_user


def get_current_admin(current_user: UserCreateResponse = Depends(get_current_user)) -> UserCreateResponse:
    """
    管理员权限校验依赖：仅允许 role == "admin" 的用户访问
    """
    if getattr(current_user, "role", "user") != "admin":
        raise HTTPException(status_code=403, detail="权限不足，仅管理员可访问")
    return current_user