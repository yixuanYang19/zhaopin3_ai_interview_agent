#数据访问层
import logging
from models import RefreshTokenModel
from models.UserModel import UserModel
from database.session import Session
from datetime import datetime

logger = logging.getLogger(__name__)



def select_user_by_username(username:str,db:Session) -> UserModel | None:
    """
    根据用户名查询用户
    """
    return db.query(UserModel).filter(UserModel.username == username).first()

def select_user_by_id(user_id:int,db:Session) -> UserModel | None:
    """
    根据ID查询单个用户
    """
    return db.query(UserModel).filter(UserModel.id == user_id).first()

def select_all_users(db:Session, skip:int = 0, limit:int = 100) -> list[UserModel]:
    """
    查询多条用户（支持分页）
    """
    return db.query(UserModel).offset(skip).limit(limit).all()

def insert_user(user:UserModel,db:Session):
    """
    插入用户
    """
    try:
        db.add(user)
        db.commit() # 提交事务  事务有4个基本特性ACID
        db.refresh(user)
        return user
    except Exception as e:
        db.rollback() #回滚事务
        logger.error(f"插入用户失败: {e}", exc_info=True)
        return None


def update_user_by_id(user_id:int, update_data:dict,db:Session) -> UserModel | None:
    """
    根据ID更新用户信息
    """
    try:
        user = db.query(UserModel).filter(UserModel.id == user_id).first()
        if not user:
            return None
        for key, value in update_data.items():
            if value is not None and hasattr(user, key):
                setattr(user, key, value)
        user.updated_at = datetime.now()
        db.commit()
        db.refresh(user)
        return user
    except Exception as e:
        db.rollback()
        logger.error(f"更新用户失败 (id={user_id}): {e}", exc_info=True)
        return None


def delete_user_by_id(user_id:int,db:Session) -> bool:
    """
    根据ID删除用户
    """
    try:
        user = db.query(UserModel).filter(UserModel.id == user_id).first()
        if not user:
            return False
        db.delete(user)
        db.commit()
        return True
    except Exception as e:
        db.rollback()
        logger.error(f"删除用户失败 (id={user_id}): {e}", exc_info=True)
        return False


def save_refresh_token(refresh_token:RefreshTokenModel,db:Session):
    """
    保存刷新令牌
    """
    try:
        db.add(refresh_token)
        db.commit() # 提交事务  事务有4个基本特性ACID
        db.refresh(refresh_token)
        return refresh_token
    except Exception as e:
        db.rollback()
        logger.error(f"保存刷新令牌失败: {e}", exc_info=True)
        return None


