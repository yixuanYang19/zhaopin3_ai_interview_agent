#接口层：写API路由，接收HTTP请求，调用service层的业务方法，返回响应

from fastapi import APIRouter,Depends,Query
from schema.user_schema import UserCreate,UserUpdate,MessageResponse,SendCodeRequest,CodeLoginRequest,AdminUserCreate
from database.session import Session,get_db
from service.user_service import user_register,user_login
from schema.user_schema import UserCreateResponse,LoginResponse,UserLogin
from core.security import get_current_user, get_current_admin
from service.user_service import get_user_by_id,get_all_users,update_user_by_id_service,delete_user_by_id_service,admin_create_user
from service.user_service import send_verification_code,user_login_with_code


user_router = APIRouter(prefix="/user",tags=["user中心"])

@user_router.post("/register",response_model=UserCreateResponse)
def register(user:UserCreate,db:Session = Depends(get_db)):
    """
    注册用户
    """
    # 调用service里面的业务方法实现注册
    return user_register(user,db)

@user_router.post("/send_code",response_model=MessageResponse)
def send_code(req:SendCodeRequest,db:Session = Depends(get_db)):
    """
    发送验证码（邮箱或短信二选一）
    method: "email" 发送邮箱验证码 / "sms" 发送短信验证码
    """
    return send_verification_code(req,db)

@user_router.post("/login_with_code",response_model=LoginResponse)
def login_with_code(req:CodeLoginRequest,db:Session = Depends(get_db)):
    """
    验证码登录（账号+密码+验证码）
    """
    return user_login_with_code(req,db)

@user_router.post("/login",response_model=LoginResponse)
def login(user:UserLogin,db:Session = Depends(get_db)):
    """
    用户登录
    """
    # 调用service里面的业务方法实现登录
    return user_login(user,db)

@user_router.get("/info",response_model=UserCreateResponse)
def get_user_info(user:UserCreateResponse = Depends(get_current_user)):
    """
    获取用户信息
    """
    return user

# ==================== 以下为用户管理接口（仅管理员可访问） ====================

router = APIRouter(prefix="/users", tags=["用户管理"], dependencies=[Depends(get_current_admin)])

@router.post("", response_model=UserCreateResponse)
def create_user(
    user:AdminUserCreate,
    db:Session = Depends(get_db)
):
    """
    管理员新增用户（可指定角色）
    """
    return admin_create_user(user,db)

@router.get("/{user_id}", response_model=UserCreateResponse)
def query_user_by_id(
    user_id:int,
    db:Session = Depends(get_db)
):
    """
    查询单条用户（通过用户ID）
    """
    return get_user_by_id(user_id,db)


@router.get("", response_model=list[UserCreateResponse])
def query_users(
    skip:int = Query(0,ge=0,description="跳过的记录数"),
    limit:int = Query(100,ge=1,le=1000,description="每页返回的记录数"),
    db:Session = Depends(get_db)
):
    """
    查询多条用户列表（支持分页）
    """
    return get_all_users(db,skip=skip,limit=limit)


@router.put("/{user_id}", response_model=UserCreateResponse)
def update_user(
    user_id:int,
    user_update:UserUpdate,
    db:Session = Depends(get_db)
):
    """
    修改用户信息（通过ID修改指定用户）
    """
    return update_user_by_id_service(user_id,user_update,db)


@router.delete("/{user_id}", response_model=MessageResponse)
def delete_user(
    user_id:int,
    db:Session = Depends(get_db)
):
    """
    删除用户（注销用户）
    """
    return delete_user_by_id_service(user_id,db)


# ==================== 用户统计接口（仅管理员） ====================

@router.get("/stats/overview", response_model=dict)
def user_stats_overview(
    db:Session = Depends(get_db)
):
    """
    用户统计概览：用户总数、管理员数、普通用户数、活跃用户数
    """
    from models.UserModel import UserModel
    total = db.query(UserModel).count()
    admin_count = db.query(UserModel).filter(UserModel.role == "admin").count()
    user_count = db.query(UserModel).filter(UserModel.role == "user").count()
    active_count = db.query(UserModel).filter(UserModel.is_active == True).count()  # noqa: E712
    return {
        "total": total,
        "admin_count": admin_count,
        "user_count": user_count,
        "active_count": active_count
    }
