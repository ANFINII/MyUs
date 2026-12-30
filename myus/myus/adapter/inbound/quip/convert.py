from myus.usecase.quip.dto import QuipDTO
from .schema import QuipChannelOut, QuipImageOut, QuipNoteOut, QuipOut
from ..user.convert import convert_author


def convert_quip(obj: QuipDTO) -> QuipOut:
    return QuipOut(
        ulid=obj.ulid,
        parent_ulid=obj.parent_ulid,
        text=obj.text,
        like_count=obj.like_count,
        repost_count=obj.repost_count,
        reply_count=obj.reply_count,
        is_like=obj.is_like,
        is_repost=obj.is_repost,
        is_bookmark=obj.is_bookmark,
        reposted_at=obj.reposted_at,
        edited_at=obj.edited_at,
        pinned_at=obj.pinned_at,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        author=convert_author(obj.author),
        images=[QuipImageOut(thumbnail=i.thumbnail, image=i.image, width=i.width, height=i.height) for i in obj.images],
        notes=[QuipNoteOut(ulid=n.ulid, text=n.text, created_at=n.created_at) for n in obj.notes],
        channel=QuipChannelOut(ulid=obj.channel.ulid, avatar=obj.channel.avatar, name=obj.channel.name) if obj.channel is not None else None,
        reposter=convert_author(obj.reposter) if obj.reposter is not None else None,
    )


def convert_quips(objs: list[QuipDTO]) -> list[QuipOut]:
    return [convert_quip(x) for x in objs]
