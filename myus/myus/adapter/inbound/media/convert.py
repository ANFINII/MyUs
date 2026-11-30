from myus.domain.category.data import CategoryData
from myus.domain.channel.data import ChannelData
from myus.domain.hashtag.data import HashtagData
from myus.domain.media.audio.data import AudioData, HiresData
from myus.domain.media.blog.data import BlogData
from myus.domain.media.chat.data import ChatData
from myus.domain.media.comic.data import ComicData
from myus.domain.media.picture.data import PictureData, PictureImageData
from myus.domain.media.video.data import VideoData
from myus.domain.payment.product.data import ProductData
from myus.usecase.comment.dto import CommentDTO, ReplyDTO
from myus.usecase.message.dto import MessageDTO, MessagePollDTO
from myus.usecase.user.dto import AuthorDTO, MediaUserDTO
from myus.utils.functions.common import create_url
from myus.utils.functions.file import create_comic_page_url, create_picture_image_url
from .schema import VideoOut, AudioOut, BlogOut, ComicOut, PictureOut, ChatOut, HiresOut, ComicPageOut, PictureImageOut
from ..schema.category import CategoryOut
from ..schema.channel import ChannelOut, ChannelOwnerOut
from ..schema.comment import CommentOut, ReplyOut
from ..schema.hashtag import HashtagOut
from ..schema.message import MessageOut, MessagePollOptionOut, MessagePollOut, MessageReactionOut
from ..schema.payment import MoneyOut, ProductOut
from ..schema.user import AuthorOut, MediaUserOut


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


def convert_comments(objs: list[CommentDTO]) -> list[CommentOut]:
    data = [
        CommentOut(
            ulid=x.ulid,
            like_count=x.like_count,
            text=x.text,
            is_comment_like=x.is_comment_like,
            created_at=x.created_at,
            updated_at=x.updated_at,
            author=convert_author(x.author),
            replys=convert_replys(x.replys),
        ) for x in objs
    ]
    return data


def convert_replys(objs: list[ReplyDTO]) -> list[ReplyOut]:
    data = [
        ReplyOut(
            ulid=x.ulid,
            like_count=x.like_count,
            text=x.text,
            is_comment_like=x.is_comment_like,
            created_at=x.created_at,
            updated_at=x.updated_at,
            author=convert_author(x.author),
        ) for x in objs
    ]
    return data


def convert_messages(objs: list[MessageDTO]) -> list[MessageOut]:
    data = [
        MessageOut(
            ulid=m.ulid,
            reply_count=m.reply_count,
            text=m.text,
            created_at=m.created_at,
            updated_at=m.updated_at,
            author=convert_author(m.author),
            reply_authors=[convert_author(a) for a in m.reply_authors],
            reactions=[MessageReactionOut(emoji=r.emoji, reaction_count=r.reaction_count, is_reacted=r.is_reacted) for r in m.reactions],
            poll=convert_poll(m.poll) if m.poll else None,
        ) for m in objs
    ]
    return data


def convert_poll(obj: MessagePollDTO) -> MessagePollOut:
    data = MessagePollOut(
        vote_limit=obj.vote_limit,
        voter_count=obj.voter_count,
        is_closed=obj.is_closed,
        ends_at=obj.ends_at,
        options=[MessagePollOptionOut(ulid=o.ulid, text=o.text, vote_count=o.vote_count, is_voted=o.is_voted) for o in obj.options],
    )
    return data


def convert_author(obj: AuthorDTO) -> AuthorOut:
    data = AuthorOut(
        avatar=obj.avatar,
        ulid=obj.ulid,
        nickname=obj.nickname,
        follower_count=obj.follower_count,
    )
    return data


def convert_channel(obj: ChannelData) -> ChannelOut:
    data = ChannelOut(
        ulid=obj.ulid,
        avatar=create_url(obj.avatar),
        name=obj.name,
        description=obj.description,
        is_default=obj.is_default,
        subscriber_count=obj.subscriber_count,
        owner=ChannelOwnerOut(ulid=obj.owner.ulid, nickname=obj.owner.nickname, avatar=create_url(obj.owner.avatar)),
    )
    return data


def convert_category(obj: CategoryData) -> CategoryOut:
    return CategoryOut(ulid=obj.ulid, jp_name=obj.jp_name, en_name=obj.en_name)


def convert_media_user(obj: MediaUserDTO) -> MediaUserOut:
    return MediaUserOut(is_like=obj.is_like, is_subscribe=obj.is_subscribe, is_member=obj.is_member)


def convert_hashtags(objs: list[HashtagData]) -> list[HashtagOut]:
    return [HashtagOut(ulid=x.ulid, name=x.name) for x in objs]
