from myus.domain.media.chat.data import ChatData
from .schema import ChatOut
from ...metadata.category.convert import convert_category
from ....channel.convert import convert_channel


def convert_chats(objs: list[ChatData]) -> list[ChatOut]:
    data = [
        ChatOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            thumbnail=x.thumbnail,
            thread_count=x.thread_count,
            joined_count=x.joined_count,
            ends_on=x.ends_on,
            sale_ends_on=x.sale_ends_on,
            view_count=x.view_count,
            like_count=x.like_count,
            is_limited=x.is_limited,
            is_published=x.is_published,
            published_at=x.published_at,
            created_at=x.created_at,
            updated_at=x.updated_at,
            channel=convert_channel(x.channel),
            category=convert_category(x.category),
            product=None,
        ) for x in objs
    ]
    return data
