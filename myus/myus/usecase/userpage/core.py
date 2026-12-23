from dataclasses import replace
from django.utils import timezone
from myus.domain.advertise.data import AdvertiseData
from myus.domain.advertise.interface import AdvertiseInterface, FilterOption, PageOption, SortOption
from myus.domain.follow.interface import FilterOption as FollowFilterOption, FollowInterface, PageOption as FollowPageOption, SortOption as FollowSortOption
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, NotFoundError, Result
from myus.utils.functions.common import create_url
from myus.utils.functions.transaction import atomic_result
from .convert import save_userpage_view_data
from ..advertise.convert import is_active
from ..media.dto import HomeDTO
from ..media.main.audio.core import get_audios
from ..media.main.blog.core import get_blogs
from ..media.main.chat.core import get_chats
from ..media.main.comic.core import get_comics
from ..media.main.picture.core import get_pictures
from ..media.main.video.core import get_videos
from ..user.convert import get_author_map_data
from ..user.core import get_visible_user_data
from ..user.dto import AuthorDTO


@Result.shield_exception()
def get_userpage_media(limit: int, search: str, owner_id: int, channel_id: int = 0) -> Result[HomeDTO, FatalError]:
    videos_ret = get_videos(owner_id=owner_id, channel_id=channel_id, search=search, limit=limit)
    if videos_ret.is_err:
        return Result.err(videos_ret.err_value)

    audios_ret = get_audios(owner_id=owner_id, channel_id=channel_id, search=search, limit=limit)
    if audios_ret.is_err:
        return Result.err(audios_ret.err_value)

    blogs_ret = get_blogs(owner_id=owner_id, channel_id=channel_id, search=search, limit=limit)
    if blogs_ret.is_err:
        return Result.err(blogs_ret.err_value)

    comics_ret = get_comics(owner_id=owner_id, channel_id=channel_id, search=search, limit=limit)
    if comics_ret.is_err:
        return Result.err(comics_ret.err_value)

    pictures_ret = get_pictures(owner_id=owner_id, channel_id=channel_id, search=search, limit=limit)
    if pictures_ret.is_err:
        return Result.err(pictures_ret.err_value)

    chats_ret = get_chats(owner_id=owner_id, channel_id=channel_id, search=search, limit=limit)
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
def get_userpage_advertises(search: str, owner_id: int) -> Result[tuple[list[AdvertiseData], dict[int, AuthorDTO]], FatalError]:
    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(FilterOption(search=search, is_published=True, owner_id=owner_id), SortOption(is_asc=True), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    author_map_ret = get_author_map_data([owner_id])
    if author_map_ret.is_err:
        return Result.err(author_map_ret.err_value)

    author_map = author_map_ret.ok_value
    today = timezone.localdate()
    data = [replace(o, image=create_url(o.image), video=create_url(o.video)) for o in objs if is_active(o, today)]
    return Result.ok((data, author_map))


@Result.shield_exception()
def is_followed(follower_id: int, followee_id: int) -> Result[bool, FatalError]:
    repo = injector.get(FollowInterface)
    ids_ret = repo.get_ids(FollowFilterOption(follower_id=follower_id, followee_id=followee_id), FollowSortOption(), FollowPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.ok(False)

    follows_ret = repo.bulk_get(ids)
    if follows_ret.is_err:
        return Result.err(follows_ret.err_value)

    follows = follows_ret.ok_value
    return Result.ok(follows[0].is_active)


@Result.shield_exception()
def increment_userpage_view(ulid: str, ip_address: str) -> Result[None, FindError]:
    user_ret = get_visible_user_data(ulid)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.userNotFound"))

    user_id = user.user.id
    save_ret = atomic_result(lambda: save_userpage_view_data(user_id, ip_address))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)
