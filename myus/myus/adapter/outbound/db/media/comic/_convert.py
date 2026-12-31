from django_ulid.models import ulid
from myus.db.models.media import Comic
from myus.domain.hashtag.data import HashtagData
from myus.domain.media.comic.data import ComicData
from ...category._convert import convert_data as category_data
from ...channel._convert import convert_data as channel_data


def convert_data(obj: Comic, hashtags: list[HashtagData]) -> ComicData:
    assert hasattr(obj, "like_count"), "like_count is required"
    return ComicData(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        thumbnail=obj.thumbnail.name or "",
        free_pages=obj.free_pages,
        view_count=obj.view_count,
        like_count=obj.like_count,
        is_limited=obj.is_limited,
        is_published=obj.is_published,
        published_at=obj.published_at,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        pages=[p.image.name for p in obj.comic.all() if p.image.name],
        channel=channel_data(obj.channel),
        category=category_data(obj.category),
        hashtags=hashtags,
    )


def marshal_data(data: ComicData) -> Comic:
    return Comic(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        channel_id=data.channel.id,
        category_id=data.category.id,
        title=data.title,
        content=data.content,
        thumbnail=data.thumbnail,
        free_pages=data.free_pages,
        view_count=data.view_count,
        is_limited=data.is_limited,
        is_published=data.is_published,
        published_at=data.published_at,
    )
