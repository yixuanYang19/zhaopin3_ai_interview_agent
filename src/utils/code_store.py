#验证码存储工具（内存存储 + 过期机制）
import random
import time

# 存储结构: {username: {"code": "123456", "expire": 时间戳}}
_code_store: dict = {}

# 验证码有效期：5分钟（秒）
CODE_EXPIRE_SECONDS = 300


def generate_code() -> str:
    """生成6位数字验证码"""
    return str(random.randint(100000, 999999))


def save_code(username: str, code: str):
    """保存验证码"""
    _code_store[username] = {
        "code": code,
        "expire": time.time() + CODE_EXPIRE_SECONDS
    }


def verify_code(username: str, code: str) -> bool:
    """验证验证码是否正确且未过期"""
    record = _code_store.get(username)
    if not record:
        return False
    # 检查是否过期
    if time.time() > record["expire"]:
        del _code_store[username]
        return False
    # 检查验证码是否匹配
    if record["code"] != code:
        return False
    # 验证成功后删除验证码（一次性使用）
    del _code_store[username]
    return True


def remove_code(username: str):
    """手动删除验证码"""
    if username in _code_store:
        del _code_store[username]
