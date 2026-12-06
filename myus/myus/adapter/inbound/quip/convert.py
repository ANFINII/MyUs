from myus.usecase.quip.dto import QuipDTO
from .schema import QuipOut
from ..user.convert import convert_author


def convert_quip(obj: QuipDTO) -> QuipOut:
    return QuipOut(
        ulid=obj.ulid,
        text=obj.text,
        like_count=obj.like_count,
        is_like=obj.is_like,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        author=convert_author(obj.author),
    )


def convert_quips(objs: list[QuipDTO]) -> list[QuipOut]:
    return [convert_quip(x) for x in objs]
