from myus.usecase.media.interaction.comment.dto import CommentDTO, ReplyDTO
from .schema import CommentOut, ReplyOut
from ....user.convert import convert_author


def convert_comments(objs: list[CommentDTO]) -> list[CommentOut]:
    data = [
        CommentOut(
            ulid=x.ulid,
            text=x.text,
            like_count=x.like_count,
            is_comment_like=x.is_comment_like,
            pinned_at=x.pinned_at,
            created_at=x.created_at,
            updated_at=x.updated_at,
            author=convert_author(x.author),
            replys=convert_replys(x.replys),
        ) for x in objs
    ]
    return data


def convert_replys(objs: list[ReplyDTO]) -> list[ReplyOut]:
    data = [
        ReplyOut(
            ulid=x.ulid,
            text=x.text,
            like_count=x.like_count,
            is_comment_like=x.is_comment_like,
            created_at=x.created_at,
            updated_at=x.updated_at,
            author=convert_author(x.author),
        ) for x in objs
    ]
    return data
