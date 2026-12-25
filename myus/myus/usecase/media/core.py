from myus.domain.media.comic.interface import ComicInterface
from myus.domain.media.common import FilterOption, PageOption, SortOption
from myus.domain.media.picture.interface import PictureInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, NotFoundError, Result
from myus.utils.enum.analytics import AnalyticsSource
from myus.utils.enum.media import MediaSort, MediaType
from myus.utils.functions.file import comic_storage, picture_storage, create_thumbnail_url
from myus.utils.functions.map import prefecture_region
from myus.utils.functions.media import recreate_small_thumbnail, save_missing_page_thumbnail
from myus.utils.functions.transaction import atomic_result
from .common import get_media_repository, save_view_count_data
from .dto import HomeDTO, MediaLinkDTO
from .main.audio.core import get_audios
from .main.blog.core import get_blogs
from .main.chat.core import get_chats
from .main.comic.core import get_comics
from .main.picture.core import get_pictures
from .main.video.core import get_videos
from ..analytics.convert import channel_analytics_data, media_analytics_data, save_analytics_viewer_data, save_watch_history_data
from ..user.core import get_user_data


@Result.shield_exception()
def get_home(limit: int, search: str, sort: MediaSort) -> Result[HomeDTO, FatalError]:
    videos_ret = get_videos(search=search, sort=sort, limit=limit)
    if videos_ret.is_err:
        return Result.err(videos_ret.err_value)

    audios_ret = get_audios(search=search, sort=sort, limit=limit)
    if audios_ret.is_err:
        return Result.err(audios_ret.err_value)

    blogs_ret = get_blogs(search=search, sort=sort, limit=limit)
    if blogs_ret.is_err:
        return Result.err(blogs_ret.err_value)

    comics_ret = get_comics(search=search, sort=sort, limit=limit)
    if comics_ret.is_err:
        return Result.err(comics_ret.err_value)

    pictures_ret = get_pictures(search=search, sort=sort, limit=limit)
    if pictures_ret.is_err:
        return Result.err(pictures_ret.err_value)

    chats_ret = get_chats(search=search, sort=sort, limit=limit)
    if chats_ret.is_err:
        return Result.err(chats_ret.err_value)

    videos, _ = videos_ret.ok_value
    audios, _ = audios_ret.ok_value
    blogs, _ = blogs_ret.ok_value
    comics, _ = comics_ret.ok_value
    pictures, _ = pictures_ret.ok_value
    chats, _ = chats_ret.ok_value
    return Result.ok(HomeDTO(videos=videos, audios=audios, blogs=blogs, comics=comics, pictures=pictures, chats=chats))


@Result.shield_exception()
def get_media_link(media_type: MediaType, ulid: str) -> Result[MediaLinkDTO, FindError]:
    repo = get_media_repository(media_type)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, is_published=True), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    return Result.ok(MediaLinkDTO(media_type=media_type, ulid=obj.ulid, title=obj.title, thumbnail=create_thumbnail_url(obj.thumbnail), channel_name=obj.channel.name))


@Result.shield_exception()
def increment_media_view(user_id: int | None, media_type: MediaType, ulid: str, source: AnalyticsSource, ip_address: str) -> Result[int, FindError]:
    region = None
    is_history_saved = True
    if user_id is not None:
        user_ret = get_user_data(user_id=user_id)
        if user_ret.is_err:
            return Result.err(user_ret.err_value)

        user = user_ret.ok_value
        if user is not None:
            region = prefecture_region(user.profile.country, user.profile.prefecture)
            is_history_saved = user.custom.is_history_saved

    repo = get_media_repository(media_type)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, is_published=True), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    view_ret = atomic_result(lambda: save_view_count_data(media_type, obj.id, obj.view_count, media_analytics_data(media_type, obj), ip_address, obj.category.ulid, region, source))
    if view_ret.is_err:
        return Result.err(view_ret.err_value)

    if user_id is not None and is_history_saved and media_type not in (MediaType.VIDEO, MediaType.AUDIO):
        history_ret = save_watch_history_data(user_id, media_type, obj.id, 0)
        if history_ret.is_err:
            return Result.err(history_ret.err_value)

    if user_id is not None and user_id != obj.channel.owner.id and is_history_saved:
        view_channel_ret = atomic_result(lambda: save_analytics_viewer_data(channel_analytics_data(obj.channel), user_id))
        if view_channel_ret.is_err:
            return Result.err(view_channel_ret.err_value)

    view_count = view_ret.ok_value
    return Result.ok(view_count)


@Result.shield_exception()
def create_page_thumbnails() -> Result[int, FatalError]:
    comic_repo = injector.get(ComicInterface)
    comic_ids_ret = comic_repo.get_ids(FilterOption(), SortOption(is_asc=True), PageOption(limit=0))
    if comic_ids_ret.is_err:
        return Result.err(comic_ids_ret.err_value)

    comic_ids = comic_ids_ret.ok_value
    comics_ret = comic_repo.bulk_get(comic_ids)
    if comics_ret.is_err:
        return Result.err(comics_ret.err_value)

    picture_repo = injector.get(PictureInterface)
    picture_ids_ret = picture_repo.get_ids(FilterOption(), SortOption(is_asc=True), PageOption(limit=0))
    if picture_ids_ret.is_err:
        return Result.err(picture_ids_ret.err_value)

    picture_ids = picture_ids_ret.ok_value
    pictures_ret = picture_repo.bulk_get(picture_ids)
    if pictures_ret.is_err:
        return Result.err(pictures_ret.err_value)

    comics = comics_ret.ok_value
    pictures = pictures_ret.ok_value
    comic_count = sum(save_missing_page_thumbnail(page, comic_storage()) for obj in comics for page in obj.pages)
    picture_count = sum(save_missing_page_thumbnail(image.image, picture_storage()) for obj in pictures for image in obj.images)
    return Result.ok(comic_count + picture_count)


@Result.shield_exception()
def recreate_small_thumbnails() -> Result[int, FatalError]:
    count = 0
    for media_type in MediaType:
        repo = get_media_repository(media_type)
        ids_ret = repo.get_ids(FilterOption(), SortOption(is_asc=True), PageOption(limit=0))
        if ids_ret.is_err:
            return Result.err(ids_ret.err_value)

        ids = ids_ret.ok_value
        objs_ret = repo.bulk_get(ids)
        if objs_ret.is_err:
            return Result.err(objs_ret.err_value)

        objs = objs_ret.ok_value
        count += sum(recreate_small_thumbnail(obj.thumbnail) for obj in objs)

    return Result.ok(count)
