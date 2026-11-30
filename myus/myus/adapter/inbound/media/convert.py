from myus.domain.media.audio.data import AudioData, HiresData
from myus.domain.media.blog.data import BlogData
from myus.domain.media.chat.data import ChatData
from myus.domain.media.comic.data import ComicData
from myus.domain.media.picture.data import PictureData, PictureImageData
from myus.domain.media.video.data import VideoData
from myus.domain.payment.product.data import ProductData
from myus.utils.functions.file import create_comic_page_url, create_picture_image_url
from .schema import VideoOut, AudioOut, BlogOut, ComicOut, PictureOut, ChatOut, HiresOut, ComicPageOut, PictureImageOut
from ..category.convert import convert_category
from ..channel.convert import convert_channel
from ..schema.payment import MoneyOut, ProductOut


def convert_videos(objs: list[VideoData], is_owner: bool = False) -> list[VideoOut]:
    data = [
        VideoOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            image=x.image,
            video=x.video if is_owner or not x.is_limited else "",
            convert=x.convert if is_owner or not x.is_limited else "",
            encode_status=x.encode_status,
            is_ad_shown=x.is_ad_shown,
            view_count=x.view_count,
            like_count=x.like_count,
            is_limited=x.is_limited,
            is_published=x.is_published,
            published_at=x.published_at,
            created_at=x.created_at,
            updated_at=x.updated_at,
            channel=convert_channel(x.channel),
            category=convert_category(x.category),
        ) for x in objs
    ]
    return data


def convert_audios(objs: list[AudioData], is_owner: bool = False) -> list[AudioOut]:
    data = [
        AudioOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            lyric=x.lyric if is_owner or not x.is_limited else "",
            image=x.image,
            audio=x.audio if is_owner or not x.is_limited else "",
            gain=x.gain,
            encode_status=x.encode_status,
            view_count=x.view_count,
            like_count=x.like_count,
            is_limited=x.is_limited,
            is_published=x.is_published,
            published_at=x.published_at,
            created_at=x.created_at,
            updated_at=x.updated_at,
            channel=convert_channel(x.channel),
            category=convert_category(x.category),
            hires=None,
            product=None,
        ) for x in objs
    ]
    return data


def convert_hires(hires: HiresData | None) -> HiresOut | None:
    if hires is None:
        return None

    return HiresOut(sample_rate=hires.sample_rate, bit_depth=hires.bit_depth)


def convert_product(product: ProductData | None) -> ProductOut | None:
    if product is None:
        return None

    return ProductOut(ulid=product.ulid, price=MoneyOut(amount=product.price.amount, currency=product.price.currency))


def convert_blogs(objs: list[BlogData], is_owner: bool = False) -> list[BlogOut]:
    data = [
        BlogOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            image=x.image,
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


def convert_comics(objs: list[ComicData], is_owner: bool = False) -> list[ComicOut]:
    data = [
        ComicOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            image=x.image,
            free_pages=x.free_pages,
            pages=[ComicPageOut(path=p, url=create_comic_page_url(p)) for p in x.pages] if is_owner or not x.is_limited else [],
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


def convert_pictures(objs: list[PictureData], is_owner: bool = False) -> list[PictureOut]:
    data = [
        PictureOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            image=x.image,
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
    return [PictureImageOut(path=x.image, url=create_picture_image_url(x.image), width=x.width, height=x.height, format=x.format) for x in objs]


def convert_chats(objs: list[ChatData]) -> list[ChatOut]:
    data = [
        ChatOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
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
