#屏蔽词数据访问层
import logging
from models.BannedWordModel import BannedWordModel
from database.session import Session
from datetime import datetime

logger = logging.getLogger(__name__)


def select_all_banned_words(db: Session) -> list[BannedWordModel]:
    """
    查询所有屏蔽词
    """
    return db.query(BannedWordModel).order_by(BannedWordModel.created_at.desc()).all()


def select_banned_word_by_id(banned_word_id: int, db: Session) -> BannedWordModel | None:
    """
    根据ID查询屏蔽词
    """
    return db.query(BannedWordModel).filter(BannedWordModel.id == banned_word_id).first()


def select_banned_word_by_word(word: str, db: Session) -> BannedWordModel | None:
    """
    根据词内容查询屏蔽词
    """
    return db.query(BannedWordModel).filter(BannedWordModel.word == word).first()


def insert_banned_word(banned_word: BannedWordModel, db: Session) -> BannedWordModel | None:
    """
    插入屏蔽词
    """
    try:
        db.add(banned_word)
        db.commit()
        db.refresh(banned_word)
        return banned_word
    except Exception as e:
        db.rollback()
        logger.error(f"插入屏蔽词失败: {e}", exc_info=True)
        return None


def update_banned_word_by_id(banned_word_id: int, word: str, db: Session) -> BannedWordModel | None:
    """
    根据ID更新屏蔽词内容
    """
    try:
        item = db.query(BannedWordModel).filter(BannedWordModel.id == banned_word_id).first()
        if not item:
            return None
        item.word = word
        db.commit()
        db.refresh(item)
        return item
    except Exception as e:
        db.rollback()
        logger.error(f"更新屏蔽词失败 (id={banned_word_id}): {e}", exc_info=True)
        return None


def delete_banned_word_by_id(banned_word_id: int, db: Session) -> bool:
    """
    根据ID删除屏蔽词
    """
    try:
        item = db.query(BannedWordModel).filter(BannedWordModel.id == banned_word_id).first()
        if not item:
            return False
        db.delete(item)
        db.commit()
        return True
    except Exception as e:
        db.rollback()
        logger.error(f"删除屏蔽词失败 (id={banned_word_id}): {e}", exc_info=True)
        return False


def select_all_banned_word_strings(db: Session) -> list[str]:
    """
    查询所有屏蔽词内容字符串列表（供面试对话实时检测使用，带进程内缓存）
    """
    cache = _banned_word_cache.get()
    now = datetime.now().timestamp()
    if cache is not None and cache["fetched_at"] and now - cache["fetched_at"] < 10:
        return cache["words"]
    words = [b.word for b in db.query(BannedWordModel).all()]
    _banned_word_cache.set({"words": words, "fetched_at": now})
    return words


import threading
from typing import Any

class _BannedWordCache:
    def __init__(self):
        self._data: dict[str, Any] | None = None
        self._lock = threading.Lock()

    def get(self):
        with self._lock:
            return self._data

    def set(self, value):
        with self._lock:
            self._data = value

    def invalidate(self):
        with self._lock:
            self._data = None


_banned_word_cache = _BannedWordCache()
