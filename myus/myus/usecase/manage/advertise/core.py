from dataclasses import replace
from datetime import datetime
from ninja import UploadedFile
from myus.domain.advertise.data import AdvertiseData
from myus.domain.advertise.interface import ADVERTISE_PAGE_SIZE, AdvertiseInterface, FilterOption, PageOption, SortOption
from myus.domain.advertise.price import advertise_format, format_rate, regions_price
from myus.domain.advertise.validation import ADVERTISE_VIDEO_MAX_SECONDS, ADVERTISE_WEEKS
from myus.domain.payment.data import Money
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, InputError, NotFoundError, Result, ValidationError
from myus.utils.enum.advertise import AdvertiseType, AdvertiseStatus, AdvertiseFormat
from myus.utils.enum.i18n import Region
from myus.utils.enum.upload import ImageUpload, MediaUpload
from myus.utils.functions.common import create_url
from myus.utils.functions.map import country_currency
from myus.utils.functions.media import probe_duration, probe_upload, save_upload, validate_uploads
from myus.utils.functions.validation import has_url
from ...advertise._convert import get_advertise_price_data
from ...dto.advertise import AdvertiseCreateDTO, AdvertisePriceDTO, AdvertiseUpdateDTO
from ...user.core import get_user_data


ADVERTISE_PERSONAL_LIMIT = 5


@Result.shield_exception()
def get_manage_advertises(user_id: int, search: str, page: PageOption = PageOption(limit=ADVERTISE_PAGE_SIZE)) -> Result[tuple[list[AdvertiseData], int], FatalError]:
    repo = injector.get(AdvertiseInterface)
    filter = FilterOption(search=search, owner_id=user_id)
    total_ret = repo.count(filter)
    if total_ret.is_err:
        return Result.err(total_ret.err_value)

    total = total_ret.ok_value
    ids_ret = repo.get_ids(filter, SortOption(), page)
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids=ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    data = [replace(o,
        image=create_url(o.image),
        video=create_url(o.video),
    ) for o in objs]

    return Result.ok((data, total))


@Result.shield_exception()
def get_manage_advertise(user_id: int, ulid: str) -> Result[AdvertiseData, FindError]:
    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, owner_id=user_id), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", ulid=ulid, user_id=user_id)
        return Result.err(NotFoundError("error.advertiseNotFound"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    return Result.ok(replace(obj,
        image=create_url(obj.image),
        video=create_url(obj.video),
    ))


@Result.shield_exception()
def create_manage_advertise(user_id: int, input: AdvertiseCreateDTO, image: UploadedFile, video: UploadedFile | None) -> Result[AdvertiseData, InputError]:
    if has_url(input.url):
        return Result.err(ValidationError("error.urlInvalid"))

    if input.type == AdvertiseType.ONE and input.ends_on is None:
        return Result.err(ValidationError("error.periodRequired"))

    if input.type == AdvertiseType.ALL and input.weeks not in ADVERTISE_WEEKS:
        return Result.err(ValidationError("error.advertiseWeeks"))

    upload_ret = validate_uploads([(image, ImageUpload.ADVERTISE), (video, MediaUpload.ADVERTISE)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    duration = probe_upload(video, probe_duration) if video is not None else 0.0
    if video is not None and not 0 < duration <= ADVERTISE_VIDEO_MAX_SECONDS:
        log.info("video too long", user_id=user_id, duration=duration)
        return Result.err(ValidationError("error.advertiseVideoLength"))

    repo = injector.get(AdvertiseInterface)
    if input.type == AdvertiseType.ONE:
        count_ret = repo.count(FilterOption(owner_id=user_id, advertise_type=AdvertiseType.ONE))
        if count_ret.is_err:
            return Result.err(count_ret.err_value)

        count = count_ret.ok_value
        if count >= ADVERTISE_PERSONAL_LIMIT:
            log.error("limit exceeded", user_id=user_id, count=count)
            return Result.err(ValidationError("error.createFailed"))

    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", user_id=user_id)
        return Result.err(NotFoundError("error.createFailed"))

    is_all = input.type == AdvertiseType.ALL
    currency = country_currency(user.profile.country)
    format = advertise_format(duration)
    price = Money(amount=0, currency=currency)
    if is_all:
        price_ret = get_advertise_price_data(input.weeks, format, input.regions, currency)
        if price_ret.is_err:
            return Result.err(price_ret.err_value)

        advertise_price = price_ret.ok_value
        price = advertise_price.price

    new_data = AdvertiseData(
        id=0,
        ulid="",
        author_id=user_id,
        transaction_id=0,
        title=input.title,
        url=input.url,
        content=input.content,
        image=save_upload(image, ImageUpload.ADVERTISE, user.user.ulid),
        video=save_upload(video, MediaUpload.ADVERTISE, user.user.ulid) if video is not None else "",
        view_count=0,
        impression=0,
        weeks=input.weeks if is_all else 0,
        price=price,
        type=input.type,
        status=AdvertiseStatus.PENDING if is_all else AdvertiseStatus.ACTIVE,
        format=format,
        is_published=input.is_published,
        ends_on=None if is_all else input.ends_on,
        created_at=datetime.min,
        updated_at=datetime.min,
        regions=input.regions if is_all else [],
    )

    new_ids_ret = repo.bulk_save([new_data])
    if new_ids_ret.is_err:
        return Result.err(new_ids_ret.err_value)

    new_ids = new_ids_ret.ok_value
    assert len(new_ids) == 1, "作成に失敗しました"

    objs_ret = repo.bulk_get(new_ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0])


@Result.shield_exception()
def update_manage_advertise(user_id: int, ulid: str, input: AdvertiseUpdateDTO, image: UploadedFile | None, video: UploadedFile | None) -> Result[None, InputError]:
    if has_url(input.url):
        return Result.err(ValidationError("error.urlInvalid"))

    upload_ret = validate_uploads([(image, ImageUpload.ADVERTISE), (video, MediaUpload.ADVERTISE)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, owner_id=user_id), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.warning("not found", ulid=ulid, user_id=user_id)
        return Result.err(NotFoundError("error.saveFailed"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    if obj.type == AdvertiseType.ONE and input.ends_on is None:
        return Result.err(ValidationError("error.periodRequired"))

    duration = probe_upload(video, probe_duration) if video is not None else 0.0
    if video is not None and not 0 < duration <= ADVERTISE_VIDEO_MAX_SECONDS:
        log.info("video too long", ulid=ulid, duration=duration)
        return Result.err(ValidationError("error.advertiseVideoLength"))

    format = advertise_format(duration) if video is not None else obj.format
    if obj.type == AdvertiseType.ALL and obj.status == AdvertiseStatus.ACTIVE and format_rate(format) > format_rate(obj.format):
        log.info("format exceeded", ulid=ulid, format=format.value, paid_format=obj.format.value)
        return Result.err(ValidationError("error.advertiseFormatExceeded"))

    currency = obj.price.currency
    if obj.type == AdvertiseType.ALL and obj.status == AdvertiseStatus.ACTIVE and regions_price(input.regions, currency).amount > regions_price(obj.regions, currency).amount:
        log.info("regions exceeded", ulid=ulid, regions=[r.value for r in input.regions], paid_regions=[r.value for r in obj.regions])
        return Result.err(ValidationError("error.advertiseRegionsExceeded"))

    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", user_id=user_id)
        return Result.err(NotFoundError("error.saveFailed"))

    price = obj.price
    if obj.type == AdvertiseType.ALL and obj.status == AdvertiseStatus.PENDING:
        price_ret = get_advertise_price_data(obj.weeks, format, input.regions, currency)
        if price_ret.is_err:
            return Result.err(price_ret.err_value)

        advertise_price = price_ret.ok_value
        price = advertise_price.price

    update_data = replace(obj,
        title=input.title,
        url=input.url,
        content=input.content,
        format=format,
        price=price,
        regions=input.regions if obj.type == AdvertiseType.ALL else [],
        is_published=input.is_published,
        ends_on=input.ends_on if obj.type == AdvertiseType.ONE else obj.ends_on,
    )
    if image is not None:
        update_data = replace(update_data, image=save_upload(image, ImageUpload.ADVERTISE, user.user.ulid))
    if video is not None:
        update_data = replace(update_data, video=save_upload(video, MediaUpload.ADVERTISE, user.user.ulid))

    save_ret = repo.bulk_save([update_data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_manage_advertise(user_id: int, ulids: list[str]) -> Result[None, FindError]:
    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(FilterOption(ulids=ulids, owner_id=user_id), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) != len(set(ulids)):
        log.warning("not found", ulids=ulids, user_id=user_id)
        return Result.err(NotFoundError("error.deleteFailed"))

    delete_ret = repo.bulk_delete(ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def get_manage_advertise_price(user_id: int, weeks: int, format: AdvertiseFormat, regions: list[Region]) -> Result[AdvertisePriceDTO, InputError]:
    if weeks not in ADVERTISE_WEEKS:
        return Result.err(ValidationError("error.advertiseWeeks"))

    if len(regions) == 0:
        return Result.err(ValidationError("error.advertiseRegions"))

    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", user_id=user_id)
        return Result.err(NotFoundError("error.userNotFound"))

    currency = country_currency(user.profile.country)
    price_ret = get_advertise_price_data(weeks, format, regions, currency)
    if price_ret.is_err:
        return Result.err(price_ret.err_value)

    advertise_price = price_ret.ok_value
    return Result.ok(advertise_price)
