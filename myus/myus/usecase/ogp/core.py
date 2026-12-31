from django.conf import settings
from myus.domain.channel.interface import ChannelInterface
from myus.domain.media.blog.data import BlogData
from myus.domain.media.common import FilterOption, PageOption, SortOption
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FindError, NotFoundError, Result
from myus.utils.enum.media import MediaType
from myus.utils.functions.common import create_url
from myus.utils.functions.map import media_type_ogp, media_type_schema
from myus.utils.functions.ogp import OGP_FIT_TYPES, ogp_fit_image, ogp_text
from .dto import OgpDTO
from ..media.collection.series.core import get_series
from ..media.collection.playlist.core import get_playlist
from ..media.common import get_media_repository
from ..quip.convert import get_quip_data
from ..user.core import get_user_data, get_visible_user_data

OGP_DESCRIPTION_MAX = 100
OGP_QUIP_MAX = 140
OGP_QUIP_TITLE_MAX = 30


@Result.shield_exception()
def get_media_ogp(media_type: MediaType, ulid: str) -> Result[OgpDTO, FindError]:
    repo = get_media_repository(media_type)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, is_published=True), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    objs_ret = repo.bulk_get(ids=ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    path = media_type.value.lower()
    description = obj.content[:OGP_DESCRIPTION_MAX] if len(obj.content) > 0 else obj.channel.name
    image = f"{settings.FRONTEND_URL}/ogp/{path}/{obj.ulid}.jpg" if media_type in OGP_FIT_TYPES and len(obj.thumbnail) > 0 else create_url(obj.thumbnail)
    body = ogp_text(obj.richtext) if isinstance(obj, BlogData) and not obj.is_limited else ""
    is_free = len(obj.paid_text) == 0 if isinstance(obj, BlogData) else True
    data = OgpDTO(
        title=obj.title,
        name=obj.channel.name,
        description=description,
        image=image,
        url=f"{settings.FRONTEND_URL}/media/{path}/{obj.ulid}",
        type=media_type_ogp(media_type),
        card="summary_large_image",
        schema=media_type_schema(media_type),
        author=obj.channel.owner.nickname,
        published_at=obj.published_at,
        body=body,
        is_free=is_free,
    )
    return Result.ok(data)


@Result.shield_exception()
def get_media_ogp_image(media_type: MediaType, ulid: str) -> Result[bytes, FindError]:
    repo = get_media_repository(media_type)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, is_published=True), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    objs_ret = repo.bulk_get(ids=ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    if len(obj.thumbnail) == 0:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    return Result.ok(ogp_fit_image(obj.thumbnail))


@Result.shield_exception()
def get_userpage_ogp(ulid: str) -> Result[OgpDTO, FindError]:
    user_ret = get_visible_user_data(ulid)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None or not user.user.is_active:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.userNotFound"))

    nickname = user.user.nickname
    bio = user.mypage.bio
    banner = create_url(user.mypage.banner)
    data = OgpDTO(
        title=nickname,
        name="",
        description=bio[:OGP_DESCRIPTION_MAX] if len(bio) > 0 else f"{nickname}のページ",
        image=banner if len(banner) > 0 else create_url(user.user.avatar),
        url=f"{settings.FRONTEND_URL}/userpage/{user.user.ulid}",
        type="profile",
        card="summary_large_image" if len(banner) > 0 else "summary",
        schema="ProfilePage",
        author=nickname,
        published_at=None,
        body="",
        is_free=True,
    )
    return Result.ok(data)


@Result.shield_exception()
def get_series_ogp(ulid: str) -> Result[OgpDTO, FindError]:
    series_ret = get_series(None, ulid)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    series = series_ret.ok_value
    items = series.items
    data = OgpDTO(
        title=series.title,
        name=series.channel.name,
        description=f"{series.channel.name}のシリーズ。全 {len(items)} 作品",
        image=items[0].thumbnail if len(items) > 0 else "",
        url=f"{settings.FRONTEND_URL}/userpage/series/{series.ulid}",
        type="website",
        card="summary_large_image",
        schema="CreativeWorkSeries",
        author=series.channel.owner.nickname,
        published_at=None,
        body="",
        is_free=True,
    )
    return Result.ok(data)


@Result.shield_exception()
def get_playlist_ogp(ulid: str) -> Result[OgpDTO, FindError]:
    playlist_ret = get_playlist(None, ulid)
    if playlist_ret.is_err:
        return Result.err(playlist_ret.err_value)

    playlist = playlist_ret.ok_value
    nickname = playlist.author.nickname
    data = OgpDTO(
        title=playlist.title,
        name=nickname,
        description=playlist.description[:OGP_DESCRIPTION_MAX] if len(playlist.description) > 0 else f"{nickname}のプレイリスト。全 {len(playlist.audios)} 作品",
        image=playlist.thumbnail,
        url=f"{settings.FRONTEND_URL}/userpage/playlist/{playlist.ulid}",
        type="website",
        card="summary_large_image",
        schema="ItemList",
        author=nickname,
        published_at=None,
        body="",
        is_free=True,
    )
    return Result.ok(data)


@Result.shield_exception()
def get_quip_ogp(ulid: str) -> Result[OgpDTO, FindError]:
    quip_ret = get_quip_data(ulid)
    if quip_ret.is_err:
        return Result.err(quip_ret.err_value)

    quip = quip_ret.ok_value
    if quip is None:
        return Result.err(NotFoundError("error.quipNotFound"))

    author_ret = get_user_data(user_id=quip.author_id)
    if author_ret.is_err:
        return Result.err(author_ret.err_value)

    author = author_ret.ok_value
    if author is None:
        log.error("not found", ulid=ulid, author_id=quip.author_id)
        return Result.err(NotFoundError("error.userNotFound"))

    nickname = author.user.nickname
    avatar = author.user.avatar
    if quip.channel_id is not None:
        channels_ret = injector.get(ChannelInterface).bulk_get([quip.channel_id])
        if channels_ret.is_err:
            return Result.err(channels_ret.err_value)

        channels = channels_ret.ok_value
        if len(channels) == 0:
            log.error("not found", ulid=ulid, channel_id=quip.channel_id)
            return Result.err(NotFoundError("error.channelNotFound"))

        nickname = channels[0].name
        avatar = channels[0].avatar

    has_image = len(quip.images) > 0
    quip_title = " ".join(quip.text.split())[:OGP_QUIP_TITLE_MAX]
    data = OgpDTO(
        title=quip_title if len(quip_title) > 0 else nickname,
        name=nickname if len(quip_title) > 0 else "",
        description=quip.text[:OGP_QUIP_MAX],
        image=create_url(quip.images[0].image) if has_image else create_url(avatar),
        url=f"{settings.FRONTEND_URL}/quip/{quip.ulid}",
        type="article",
        card="summary_large_image" if has_image else "summary",
        schema="SocialMediaPosting",
        author=nickname,
        published_at=quip.created_at,
        body="",
        is_free=True,
    )
    return Result.ok(data)
