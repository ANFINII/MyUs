from django_ulid.models import ulid
from myus.db.models.media import Picture, PictureImage
from myus.domain.hashtag.data import HashtagData
from myus.domain.media.picture.data import PictureData, PictureImageData
from ...category._convert import convert_data as category_data
from ...channel._convert import convert_data as channel_data


def convert_data(obj: Picture, hashtags: list[HashtagData]) -> PictureData:
    assert hasattr(obj, "like_count"), "like_count is required"
    return PictureData(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        thumbnail=obj.thumbnail.name or "",
        is_commercial=obj.is_commercial,
        view_count=obj.view_count,
        like_count=obj.like_count,
        is_limited=obj.is_limited,
        is_published=obj.is_published,
        published_at=obj.published_at,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        channel=channel_data(obj.channel),
        category=category_data(obj.category),
        images=[image_data(i) for i in obj.images.all()],
        hashtags=hashtags,
    )


def image_data(obj: PictureImage) -> PictureImageData:
    return PictureImageData(
        id=obj.id,
        image=obj.image.name or "",
        format=obj.format,
        width=obj.width,
        height=obj.height,
    )


def marshal_data(data: PictureData) -> Picture:
    return Picture(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        channel_id=data.channel.id,
        category_id=data.category.id,
        title=data.title,
        content=data.content,
        thumbnail=data.thumbnail,
        is_commercial=data.is_commercial,
        view_count=data.view_count,
        is_limited=data.is_limited,
        is_published=data.is_published,
        published_at=data.published_at,
    )


def marshal_image_data(data: PictureImageData, picture_id: int, sequence: int) -> PictureImage:
    return PictureImage(
        id=data.id if data.id != 0 else None,
        picture_id=picture_id,
        image=data.image,
        format=data.format,
        width=data.width,
        height=data.height,
        sequence=sequence,
    )
