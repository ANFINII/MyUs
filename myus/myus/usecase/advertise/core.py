import random
from dataclasses import replace
from django.utils import timezone
from myus.domain.advertise.data import AdvertiseData
from myus.domain.advertise.interface import AdvertiseInterface, FilterOption, PageOption, SortOption
from myus.domain.payment.plan import get_plan
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, NotFoundError, Result
from myus.utils.enum.advertise import AdvertiseType, AdvertiseStatus
from myus.utils.enum.i18n import Region
from myus.utils.functions.common import create_url
from myus.utils.functions.map import prefecture_region
from myus.utils.functions.transaction import atomic_result
from ._convert import advertise_pace, is_active, save_view_count_data
from ..dto.user import AuthorDTO
from ..user._convert import get_author_map_data
from ..user.core import get_user_data


GLOBAL_ADVERTISE_LIMIT = 1


@Result.shield_exception()
def get_user_advertises(user_ulid: str) -> Result[list[AdvertiseData], FatalError]:
    user_ret = get_user_data(ulid=user_ulid)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.info("not found", user_ulid=user_ulid)
        return Result.ok([])

    plan = get_plan(user.user_plan.plan)
    max_count = plan.max_advertise if plan is not None else 0
    if max_count <= 0:
        return Result.ok([])

    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(FilterOption(owner_id=user.user.id, is_published=True), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.ok([])

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    today = timezone.localdate()
    active = [o for o in objs if is_active(o, today)]
    if len(active) == 0:
        return Result.ok([])

    sample_size = min(max_count, len(active))
    picked = random.sample(active, sample_size)
    return Result.ok([replace(a, image=create_url(a.image), video=create_url(a.video)) for a in picked])


@Result.shield_exception()
def get_global_advertises(user_id: int | None, is_video: bool) -> Result[tuple[list[AdvertiseData], dict[int, AuthorDTO], bool], FatalError]:
    is_advertise = True
    region = None
    if user_id is not None:
        user_ret = get_user_data(user_id=user_id)
        if user_ret.is_err:
            return Result.err(user_ret.err_value)

        user = user_ret.ok_value
        plan = get_plan(user.user_plan.plan) if user is not None else None
        if user is not None and plan is not None and plan.is_hide_global_advertise and not user.custom.is_advertise:
            is_advertise = False
        if user is not None:
            region = prefecture_region(user.profile.country, user.profile.prefecture)

    today = timezone.localdate()
    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(FilterOption(is_published=True, advertise_type=AdvertiseType.ALL, status=AdvertiseStatus.ACTIVE, ends_on=today), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.ok(([], {}, is_advertise))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    targets = [a for a in objs if region in a.regions] if region is not None else [a for a in objs if set(a.regions) == set(Region)]
    if is_video:
        targets = [a for a in targets if a.video != ""]
    picked = sorted(targets, key=lambda a: (advertise_pace(a, today), random.random()))[:GLOBAL_ADVERTISE_LIMIT]
    if is_advertise:
        for a in picked:
            impression_ret = repo.save_impression(a.id)
            if impression_ret.is_err:
                return Result.err(impression_ret.err_value)
    author_map_ret = get_author_map_data(list({a.author_id for a in picked}))
    if author_map_ret.is_err:
        return Result.err(author_map_ret.err_value)

    author_map = author_map_ret.ok_value
    data = [replace(a, image=create_url(a.image), video=create_url(a.video)) for a in picked]
    return Result.ok((data, author_map, is_advertise))


@Result.shield_exception()
def increment_advertise_read(ulid: str, ip_address: str) -> Result[int, FindError]:
    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, is_published=True), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.advertiseNotFound"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    read_ret = atomic_result(lambda: save_view_count_data(obj.id, obj.view_count, ip_address))
    if read_ret.is_err:
        return Result.err(read_ret.err_value)

    view_count = read_ret.ok_value
    return Result.ok(view_count)
