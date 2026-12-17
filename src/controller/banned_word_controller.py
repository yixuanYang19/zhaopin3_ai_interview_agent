#屏蔽词管理接口层（仅管理员可访问）

from fastapi import APIRouter, Depends
from schema.banned_word_schema import (
    BannedWordCreate,
    BannedWordUpdate,
    BannedWordInfo,
    BannedWordListResponse,
)
from schema.user_schema import MessageResponse, UserCreateResponse
from database.session import Session, get_db
from core.security import get_current_admin
from service.banned_word_service import (
    list_banned_words,
    create_banned_word,
    update_banned_word,
    delete_banned_word,
)

banned_word_router = APIRouter(prefix="/banned_words", tags=["屏蔽词管理"])


@banned_word_router.get("", response_model=BannedWordListResponse)
def query_banned_words(db: Session = Depends(get_db)):
    """
    查询所有屏蔽词（管理员可见）
    """
    return list_banned_words(db)


@banned_word_router.post("", response_model=BannedWordInfo)
def add_banned_word(
    req: BannedWordCreate,
    db: Session = Depends(get_db),
    admin: UserCreateResponse = Depends(get_current_admin),
):
    """
    新增屏蔽词（仅管理员）
    """
    return create_banned_word(req, db, admin.id)


@banned_word_router.put("/{banned_word_id}", response_model=BannedWordInfo)
def modify_banned_word(
    banned_word_id: int,
    req: BannedWordUpdate,
    db: Session = Depends(get_db),
    admin: UserCreateResponse = Depends(get_current_admin),
):
    """
    修改屏蔽词（仅管理员）
    """
    return update_banned_word(banned_word_id, req, db)


@banned_word_router.delete("/{banned_word_id}", response_model=MessageResponse)
def remove_banned_word(
    banned_word_id: int,
    db: Session = Depends(get_db),
    admin: UserCreateResponse = Depends(get_current_admin),
):
    """
    删除屏蔽词（仅管理员）
    """
    return delete_banned_word(banned_word_id, db)
