from myus.domain.media.picture.data import PictureData, PictureImageData
from myus.utils.functions.file import create_picture_image_url, thumbnail_path
from .schema import PictureImageOut, PictureOut
from ...metadata.category.convert import convert_category
from ....channel.convert import convert_channel


def convert_pictures(objs: list[PictureData], is_owner: bool = False) -> list[PictureOut]:
    data = [
        PictureOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            thumbnail=x.thumbnail,
            is_commercial=x.is_commercial,
            images=convert_picture_images(x.images) if is_owner or not x.is_limited else [],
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


def convert_picture_images(objs: list[PictureImageData]) -> list[PictureImageOut]:
    return [PictureImageOut(path=x.image, url=create_picture_image_url(x.image), thumbnail=create_picture_image_url(thumbnail_path(x.image)), format=x.format, width=x.width, height=x.height) for x in objs]
