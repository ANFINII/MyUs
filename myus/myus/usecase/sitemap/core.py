from myus.domain.media.common import FilterOption, PageOption, SortOption, SortType
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import MediaType
from .dto import SitemapDTO
from ..media.common import get_media_repository

SITEMAP_MEDIA_MAX = 2000


@Result.shield_exception()
def get_sitemap() -> Result[list[SitemapDTO], FatalError]:
    items: list[SitemapDTO] = []
    for media_type in MediaType:
        repo = get_media_repository(media_type)
        ids_ret = repo.get_ids(FilterOption(is_published=True), SortOption(sort_type=SortType.CREATED_AT), PageOption(limit=SITEMAP_MEDIA_MAX))
        if ids_ret.is_err:
            return Result.err(ids_ret.err_value)

        ids = ids_ret.ok_value
        objs_ret = repo.bulk_get(ids=ids)
        if objs_ret.is_err:
            return Result.err(objs_ret.err_value)

        objs = objs_ret.ok_value
        path = media_type.value.lower()
        items += [SitemapDTO(path=f"/media/{path}/{obj.ulid}", updated_at=obj.updated_at) for obj in objs]

    return Result.ok(items)
