from myus.domain.media.comic.data import ComicData
from myus.utils.functions.file import create_comic_page_url, thumbnail_path
from .schema import ComicPageOut, ComicOut
from ...metadata.category.convert import convert_category
from ....channel.convert import convert_channel


def convert_comics(objs: list[ComicData], is_owner: bool = False) -> list[ComicOut]:
    data = [
        ComicOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            thumbnail=x.thumbnail,
            free_pages=x.free_pages,
            pages=[ComicPageOut(path=p, url=create_comic_page_url(p), thumbnail=create_comic_page_url(thumbnail_path(p))) for p in x.pages] if is_owner or not x.is_limited else [],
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
