from collections import Counter
from datetime import timedelta
from django.utils import timezone
from myus.domain.media.common import FilterOption, PageOption, SortOption
from myus.domain.payment.purchase.interface import RANKING_LIMIT, FilterOption as PurchaseFilterOption, PageOption as PurchasePageOption, SortOption as PurchaseSortOption, PurchaseInterface
from myus.domain.product.interface import ProductInterface
from myus.domain.user.interface import UserInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, NotFoundError, Result
from myus.utils.enum.analytics import AnalyticsSource
from myus.utils.enum.media import MediaSort, MediaType, RankingPeriod
from myus.utils.functions.file import create_thumbnail_url
from myus.utils.functions.map import prefecture_region, product_media_type, ranking_period_days
from myus.utils.functions.transaction import atomic_result
from .common import get_media_repository, save_view_count_data
from .dto import MediaFilterDTO, HomeDTO, MediaLinkDTO, RankingDTO
from .main.audio.core import get_audios
from .main.blog.core import get_blogs
from .main.chat.core import get_chats
from .main.comic.core import get_comics
from .main.picture.core import get_pictures
from .main.video.core import get_videos
from ..analytics.common import get_analytics_media_map_data
from ..analytics.convert import channel_analytics_data, media_analytics_data, save_analytics_viewer_data, save_watch_history_data
from ..user.core import get_user_data


@Result.shield_exception()
def get_home(limit: int, search: str, sort: MediaSort, input: MediaFilterDTO) -> Result[HomeDTO, FatalError]:
    videos_ret = get_videos(search=search, sort=sort, limit=limit, input=input)
    if videos_ret.is_err:
        return Result.err(videos_ret.err_value)

    audios_ret = get_audios(search=search, sort=sort, limit=limit, input=input)
    if audios_ret.is_err:
        return Result.err(audios_ret.err_value)

    blogs_ret = get_blogs(search=search, sort=sort, limit=limit, input=input)
    if blogs_ret.is_err:
        return Result.err(blogs_ret.err_value)

    comics_ret = get_comics(search=search, sort=sort, limit=limit, input=input)
    if comics_ret.is_err:
        return Result.err(comics_ret.err_value)

    pictures_ret = get_pictures(search=search, sort=sort, limit=limit, input=input)
    if pictures_ret.is_err:
        return Result.err(pictures_ret.err_value)

    chats_ret = get_chats(search=search, sort=sort, limit=limit, input=input)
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
def get_ranking(period: RankingPeriod, media_type: MediaType | None) -> Result[list[RankingDTO], FatalError]:
    repo = injector.get(PurchaseInterface)
    paid_from = timezone.now() - timedelta(days=ranking_period_days(period))
    ids_ret = repo.get_ids(PurchaseFilterOption(paid_from=paid_from), PurchaseSortOption(), PurchasePageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    purchases_ret = repo.bulk_get(ids)
    if purchases_ret.is_err:
        return Result.err(purchases_ret.err_value)

    purchases = purchases_ret.ok_value
    product_counts = Counter(p.product_id for p in purchases)
    product_repo = injector.get(ProductInterface)
    products_ret = product_repo.bulk_get(list(product_counts))
    if products_ret.is_err:
        return Result.err(products_ret.err_value)

    target_types = [MediaType.AUDIO, MediaType.BLOG, MediaType.COMIC, MediaType.PICTURE] if media_type is None else [media_type]
    products = products_ret.ok_value
    counts: Counter[tuple[MediaType, int]] = Counter()
    for product in products:
        product_type = product_media_type(product.type)
        if product_type is None or product_type == MediaType.CHAT or product_type not in target_types or len(product.items) == 0:
            continue

        counts[(product_type, product.items[0].object_id)] += product_counts[product.id]

    visibles: list[tuple[MediaType, int]] = []
    for target_type in target_types:
        object_ids = [object_id for t, object_id in counts if t == target_type]
        if len(object_ids) == 0:
            continue

        visible_ids_ret = get_media_repository(target_type).get_ids(FilterOption(ids=object_ids, is_published=True), SortOption(), PageOption(limit=len(object_ids)))
        if visible_ids_ret.is_err:
            return Result.err(visible_ids_ret.err_value)

        visible_ids = visible_ids_ret.ok_value
        visibles.extend((target_type, object_id) for object_id in visible_ids)

    media_map_ret = get_analytics_media_map_data(visibles)
    if media_map_ret.is_err:
        return Result.err(media_map_ret.err_value)

    media_map = media_map_ret.ok_value
    user_repo = injector.get(UserInterface)
    users_ret = user_repo.bulk_get(list({m.channel.owner.id for m in media_map.values()}))
    if users_ret.is_err:
        return Result.err(users_ret.err_value)

    users = users_ret.ok_value
    active_ids = {u.user.id for u in users if u.user.is_active}
    actives = [obj for obj, media in media_map.items() if media.channel.owner.id in active_ids]
    ranks = sorted(actives, key=lambda obj: (counts[obj], media_map[obj].published_at), reverse=True)[:RANKING_LIMIT]
    rankings: list[RankingDTO] = []
    for obj in ranks:
        media = media_map[obj]
        rankings.append(RankingDTO(media_type=obj[0], ulid=media.ulid, title=media.title, thumbnail=create_thumbnail_url(media.thumbnail), purchase_count=counts[obj], channel=media.channel))

    return Result.ok(rankings)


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
