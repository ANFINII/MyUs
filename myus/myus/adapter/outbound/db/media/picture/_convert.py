from django_ulid.models import ulid
from myus.db.models.media import Picture, PictureImage
from myus.domain.category.data import CategoryData
from myus.domain.channel.data import ChannelData, ChannelOwnerData
from myus.domain.hashtag.data import HashtagData
from myus.domain.media.picture.data import PictureData, PictureImageData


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
        channel=ChannelData(
            id=obj.channel.id,
            ulid=obj.channel.ulid,
            avatar=obj.channel.avatar.name or "",
            name=obj.channel.name,
            description=obj.channel.description,
            subscriber_count=obj.channel.subscriber_count,
            is_default=obj.channel.is_default,
            ad_share_started_at=obj.channel.ad_share_started_at,
            archived_at=obj.channel.archived_at,
            created_at=obj.channel.created_at,
            owner=ChannelOwnerData(
                id=obj.channel.owner_id,
                ulid=obj.channel.owner.ulid,
                nickname=obj.channel.owner.nickname,
                avatar=obj.channel.owner.avatar.name or "",
                banned_at=obj.channel.owner.banned_at,
            ),
        ),
        category=CategoryData(
            id=obj.category.id,
            ulid=obj.category.ulid,
            jp_name=obj.category.jp_name,
            en_name=obj.category.en_name,
        ),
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
