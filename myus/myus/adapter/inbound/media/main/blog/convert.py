from myus.domain.media.blog.data import BlogData
from .schema import BlogOut
from ...metadata.category.convert import convert_category
from ....channel.convert import convert_channel


def convert_blogs(objs: list[BlogData], is_owner: bool = False) -> list[BlogOut]:
    data = [
        BlogOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            thumbnail=x.thumbnail,
            richtext=x.richtext if is_owner or not x.is_limited else "",
            paid_text="",
            is_promotion=x.is_promotion,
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
