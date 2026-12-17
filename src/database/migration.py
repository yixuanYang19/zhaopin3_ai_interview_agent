#数据库迁移工具：对已存在的表补充新增列（create_all 不会修改已有表结构）
import logging
from sqlalchemy import inspect, text
from database.session import engine, Session
from models.UserModel import UserModel

logger = logging.getLogger(__name__)


def _column_exists(table_name: str, column_name: str) -> bool:
    """
    判断某个表是否已存在指定列
    """
    try:
        inspector = inspect(engine)
        if table_name not in inspector.get_table_names():
            return True  # 表都不存在，交给 create_all 处理
        columns = [c["name"] for c in inspector.get_columns(table_name)]
        return column_name in columns
    except Exception as e:
        logger.warning(f"检查列是否存在失败 ({table_name}.{column_name}): {e}")
        return False


def _exec(sql: str):
    """
    执行原生 SQL
    """
    with engine.begin() as conn:
        conn.execute(text(sql))


def run_migrations():
    """
    执行数据库迁移：
    1. user 表新增 role 列（默认 user）
    2. 若不存在管理员，则将第一个用户提升为管理员（便于后台功能开箱即用）
    """
    # 1. 补充 user.role 列
    if not _column_exists("user", "role"):
        logger.info("[迁移] user 表缺少 role 列，正在添加...")
        try:
            _exec("ALTER TABLE `user` ADD COLUMN `role` VARCHAR(20) NOT NULL DEFAULT 'user'")
            logger.info("[迁移] user.role 列添加成功")
        except Exception as e:
            logger.error(f"[迁移] 添加 user.role 列失败: {e}", exc_info=True)

    # 2. 引导首个管理员
    try:
        db = Session()
        try:
            admin_count = db.query(UserModel).filter(UserModel.role == "admin").count()
            if admin_count == 0:
                first_user = db.query(UserModel).order_by(UserModel.id.asc()).first()
                if first_user:
                    first_user.role = "admin"
                    db.commit()
                    print("")
                    print("=" * 60)
                    print("[系统初始化] 未找到任何管理员，已将首个注册用户提升为管理员：")
                    print(f"    用户名: {first_user.username}")
                    print(f"    邮箱:   {first_user.email}")
                    print(f"    用户ID: {first_user.id}")
                    print(f"    请使用该账号登录以使用后台管理功能")
                    print("=" * 60)
                    print("")
                else:
                    print("")
                    print("=" * 60)
                    print("[系统初始化] 暂无管理员，请先注册一个用户，注册后将自动提升为管理员。")
                    print("=" * 60)
                    print("")
            else:
                admins = db.query(UserModel.username).filter(UserModel.role == "admin").all()
                admin_names = [a[0] for a in admins]
                print(f"[系统] 已有管理员 {admin_count} 名：{', '.join(admin_names)}")
        finally:
            db.close()
    except Exception as e:
        logger.error(f"[迁移] 引导管理员失败: {e}", exc_info=True)
