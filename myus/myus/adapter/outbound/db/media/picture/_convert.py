from django_ulid.models import ulid
from myus.db.models.media import Picture, PictureImage
from myus.domain.channel.data import ChannelData
from myus.domain.hashtag.data import HashtagData
from myus.domain.media.picture.data import PictureData, PictureImageData


def convert_data(obj: Picture) -> PictureData:
    assert hasattr(obj, "like_count"), "like_count is required"
    category = next(iter(obj.category.all()), None)
    return PictureData(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        image=obj.image.name or "",
        commercial_use=obj.commercial_use,
        read=obj.read,
        like=obj.like_count,
        publish=obj.publish,
        publish_at=obj.publish_at,
        created=obj.created,
        updated=obj.updated,
        category_ulid=category.ulid if category is not None else "",
        channel=ChannelData(
            id=obj.channel.id,
            ulid=obj.channel.ulid,
            owner_id=obj.channel.owner_id,
            owner_ulid=obj.channel.owner.ulid,
            avatar=obj.channel.avatar.name or "",
            name=obj.channel.name,
            description=obj.channel.description,
            is_default=obj.channel.is_default,
            count=obj.channel.count,
        ),
        images=[image_data(i) for i in obj.images.all()],
        hashtags=[HashtagData(id=t.id, ulid=t.ulid, name=t.name) for t in obj.hashtag.all()],
    )


def image_data(obj: PictureImage) -> PictureImageData:
    return PictureImageData(
        id=obj.id,
        image=obj.image.name or "",
        original=obj.original.name or "",
        width=obj.width,
        height=obj.height,
        size=obj.size,
        format=obj.format,
    )


def marshal_data(data: PictureData) -> Picture:
    return Picture(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        channel_id=data.channel.id,
        title=data.title,
        content=data.content,
        image=data.image,
        commercial_use=data.commercial_use,
        read=data.read,
        publish=data.publish,
        publish_at=data.publish_at,
    )


def marshal_image_data(data: PictureImageData, picture_id: int, sequence: int) -> PictureImage:
    return PictureImage(
        id=data.id if data.id != 0 else None,
        picture_id=picture_id,
        image=data.image,
        original=data.original,
        width=data.width,
        height=data.height,
        size=data.size,
        format=data.format,
        sequence=sequence,
    )
