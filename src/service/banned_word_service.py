#屏蔽词服务层
from models.BannedWordModel import BannedWordModel
from schema.banned_word_schema import BannedWordCreate, BannedWordUpdate, BannedWordInfo, BannedWordListResponse
from schema.user_schema import MessageResponse
from database.session import Session
from dao.banned_word_dao import (
    select_all_banned_words,
    select_banned_word_by_word,
    insert_banned_word,
    update_banned_word_by_id,
    delete_banned_word_by_id,
    _banned_word_cache,
)
from fastapi import HTTPException


def _to_info(b: BannedWordModel) -> BannedWordInfo:
    return BannedWordInfo(
        id=b.id,
        word=b.word,
        created_at=b.created_at,
        created_by=b.created_by,
    )


def list_banned_words(db: Session) -> BannedWordListResponse:
    """
    查询所有屏蔽词
    """
    items = select_all_banned_words(db)
    return BannedWordListResponse(
        total=len(items),
        items=[_to_info(b) for b in items],
    )


def create_banned_word(req: BannedWordCreate, db: Session, admin_id: int) -> BannedWordInfo:
    """
    新增屏蔽词
    """
    word = req.word.strip()
    if not word:
        raise HTTPException(status_code=400, detail="屏蔽词不能为空")
    existing = select_banned_word_by_word(word, db)
    if existing:
        raise HTTPException(status_code=400, detail="该屏蔽词已存在")
    item = BannedWordModel(word=word, created_by=admin_id)
    inserted = insert_banned_word(item, db)
    if not inserted:
        raise HTTPException(status_code=500, detail="新增屏蔽词失败")
    _banned_word_cache.invalidate()
    return _to_info(inserted)


def update_banned_word(banned_word_id: int, req: BannedWordUpdate, db: Session) -> BannedWordInfo:
    """
    修改屏蔽词
    """
    word = req.word.strip()
    if not word:
        raise HTTPException(status_code=400, detail="屏蔽词不能为空")
    dup = select_banned_word_by_word(word, db)
    if dup and dup.id != banned_word_id:
        raise HTTPException(status_code=400, detail="该屏蔽词已存在")
    updated = update_banned_word_by_id(banned_word_id, word, db)
    if not updated:
        raise HTTPException(status_code=404, detail=f"屏蔽词ID {banned_word_id} 不存在")
    _banned_word_cache.invalidate()
    return _to_info(updated)


def delete_banned_word(banned_word_id: int, db: Session) -> MessageResponse:
    """
    删除屏蔽词
    """
    ok = delete_banned_word_by_id(banned_word_id, db)
    if not ok:
        raise HTTPException(status_code=404, detail=f"屏蔽词ID {banned_word_id} 不存在")
    _banned_word_cache.invalidate()
    return MessageResponse(message=f"屏蔽词ID {banned_word_id} 已删除")
