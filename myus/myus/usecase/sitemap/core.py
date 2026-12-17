from myus.domain.media.common import FilterOption, PageOption, SortOption, SortType
from myus.domain.quip.interface import FilterOption as QuipFilterOption, PageOption as QuipPageOption, QuipInterface, SortOption as QuipSortOption
from myus.domain.series.interface import FilterOption as SeriesFilterOption, PageOption as SeriesPageOption, SeriesInterface, SortOption as SeriesSortOption
from myus.domain.user.interface import FilterOption as UserFilterOption, PageOption as UserPageOption, SortOption as UserSortOption, UserInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import MediaType
from .dto import SitemapDTO
from ..media.common import get_media_repository

SITEMAP_MAX = 2000


@Result.shield_exception()
def get_sitemap() -> Result[list[SitemapDTO], FatalError]:
    items: list[SitemapDTO] = []
    for media_type in MediaType:
        repo = get_media_repository(media_type)
        ids_ret = repo.get_ids(FilterOption(is_published=True), SortOption(sort_type=SortType.CREATED_AT), PageOption(limit=SITEMAP_MAX))
        if ids_ret.is_err:
            return Result.err(ids_ret.err_value)

        ids = ids_ret.ok_value
        objs_ret = repo.bulk_get(ids=ids)
        if objs_ret.is_err:
            return Result.err(objs_ret.err_value)

        objs = objs_ret.ok_value
        path = media_type.value.lower()
        items += [SitemapDTO(path=f"/media/{path}/{obj.ulid}", updated_at=obj.updated_at) for obj in objs]

    series_repo = injector.get(SeriesInterface)
    series_ids_ret = series_repo.get_ids(SeriesFilterOption(), SeriesSortOption(), SeriesPageOption(limit=SITEMAP_MAX))
    if series_ids_ret.is_err:
        return Result.err(series_ids_ret.err_value)

    series_ids = series_ids_ret.ok_value
    series_ret = series_repo.bulk_get(series_ids)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    series = series_ret.ok_value
    items += [SitemapDTO(path=f"/userpage/series/{obj.ulid}", updated_at=obj.updated_at) for obj in series]

    quip_repo = injector.get(QuipInterface)
    quip_ids_ret = quip_repo.get_ids(QuipFilterOption(), QuipSortOption(), QuipPageOption(limit=SITEMAP_MAX))
    if quip_ids_ret.is_err:
        return Result.err(quip_ids_ret.err_value)

    quip_ids = quip_ids_ret.ok_value
    quips_ret = quip_repo.bulk_get(quip_ids)
    if quips_ret.is_err:
        return Result.err(quips_ret.err_value)

    quips = quips_ret.ok_value
    items += [SitemapDTO(path=f"/quip/{obj.ulid}", updated_at=obj.updated_at) for obj in quips]

    user_repo = injector.get(UserInterface)
    user_ids_ret = user_repo.get_ids(UserFilterOption(), UserSortOption(), UserPageOption(limit=SITEMAP_MAX))
    if user_ids_ret.is_err:
        return Result.err(user_ids_ret.err_value)

    user_ids = user_ids_ret.ok_value
    users_ret = user_repo.bulk_get(user_ids)
    if users_ret.is_err:
        return Result.err(users_ret.err_value)

    users = users_ret.ok_value
    items += [SitemapDTO(path=f"/userpage/{obj.user.ulid}", updated_at=None) for obj in users if obj.user.is_active]

    return Result.ok(items)
