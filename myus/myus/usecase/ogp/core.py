from django.conf import settings
from myus.domain.media.common import FilterOption, PageOption, SortOption
from myus.utils.common.logger import log
from myus.utils.common.result import FindError, NotFoundError, Result
from myus.utils.enum.media import MediaType
from myus.utils.functions.common import create_url
from myus.utils.functions.map import media_type_ogp
from myus.utils.functions.ogp import OGP_FIT_TYPES, ogp_fit_image
from .dto import OgpDTO
from ..media.common import get_media_repository

OGP_DESCRIPTION_MAX = 100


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
    data = OgpDTO(
        title=obj.title,
        description=description,
        image=image,
        url=f"{settings.FRONTEND_URL}/media/{path}/{obj.ulid}",
        type=media_type_ogp(media_type),
        card="summary_large_image",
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
