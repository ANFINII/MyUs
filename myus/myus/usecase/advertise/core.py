import random
from dataclasses import replace
from datetime import datetime
from ninja import UploadedFile
from django.utils import timezone
from myus.domain.advertise.data import AdvertiseData
from myus.domain.advertise.interface import AdvertiseInterface, FilterOption, PageOption, SortOption, AD_PAGE_SIZE
from myus.domain.advertise.price import ad_format, format_rate, regions_price
from myus.domain.advertise.validation import AD_WEEKS, ad_video_max_seconds
from myus.domain.media.common import FilterOption as MediaFilterOption, PageOption as MediaPageOption, SortOption as MediaSortOption
from myus.domain.payment.data import MoneyData
from myus.domain.payment.plan import get_plan
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, NotFoundError, Result, InputError, ValidationError
from myus.utils.enum.advertise import AdType, AdStatus, AdFormat, AdLogType, AdLogSource, AdGender
from myus.utils.enum.i18n import Region
from myus.utils.enum.media import MediaType
from myus.utils.enum.upload import ImageUpload, MediaUpload
from myus.utils.enum.user import GenderType, AgeGroup
from myus.utils.functions.common import create_url
from myus.utils.functions.map import prefecture_region, country_currency, gender_ad_gender, born_on_age_group
from myus.utils.functions.media import convert_ad_upload, probe_duration, probe_upload, save_advertise_upload, save_upload, validate_uploads
from myus.utils.functions.transaction import atomic_result
from myus.utils.functions.validation import has_url
from .convert import AD_PLAY_LIMIT, ad_pace, is_active, get_ad_click_count_data, get_ad_play_count_data, get_ad_report_data, save_view_count_data, save_ad_log_data, get_ad_price_data
from .dto import AdvertiseCreateDTO, AdvertisePriceDTO, AdvertiseReportDTO, AdvertiseUpdateDTO
from ..analytics.convert import media_analytics_data
from ..media.common import get_media_repository
from ..user.convert import get_author_map_data
from ..user.core import get_user_data
from ..user.dto import AuthorDTO


GLOBAL_AD_LIMIT = 1
AD_PERSONAL_LIMIT = 5
AD_LOG_ATTEMPTS = 5


@Result.shield_exception()
def create_advertise(user_id: int, input: AdvertiseCreateDTO, image: UploadedFile, video: UploadedFile | None) -> Result[AdvertiseData, InputError]:
    if has_url(input.url):
        return Result.err(ValidationError("error.urlInvalid"))

    if input.type == AdType.ONE and input.ends_on is None:
        return Result.err(ValidationError("error.adPeriodRequired"))

    if input.type == AdType.ALL and input.weeks not in AD_WEEKS:
        return Result.err(ValidationError("error.adWeeksInvalid"))

    upload_ret = validate_uploads([(image, ImageUpload.ADVERTISE), (video, MediaUpload.ADVERTISE)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    duration = probe_upload(video, probe_duration) if video is not None else 0.0
    if video is not None and not 0 < duration <= ad_video_max_seconds(input.type):
        log.info("video too long", user_id=user_id, duration=duration)
        return Result.err(ValidationError("error.adVideoTooLong"))

    video_content = None
    if video is not None:
        convert_ret = convert_ad_upload(video)
        if convert_ret.is_err:
            return Result.err(convert_ret.err_value)

        video_content = convert_ret.ok_value

    repo = injector.get(AdvertiseInterface)
    if input.type == AdType.ONE:
        count_ret = repo.count(FilterOption(owner_id=user_id, advertise_type=AdType.ONE))
        if count_ret.is_err:
            return Result.err(count_ret.err_value)

        count = count_ret.ok_value
        if count >= AD_PERSONAL_LIMIT:
            log.error("limit exceeded", user_id=user_id, count=count)
            return Result.err(ValidationError("error.createFailed"))

    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", user_id=user_id)
        return Result.err(NotFoundError("error.createFailed"))

    is_all = input.type == AdType.ALL
    currency = country_currency(user.profile.country)
    format = ad_format(duration)
    price = MoneyData(amount=0, currency=currency)
    if is_all:
        price_ret = get_ad_price_data(input.weeks, format, input.regions, currency)
        if price_ret.is_err:
            return Result.err(price_ret.err_value)

        ad_price = price_ret.ok_value
        price = ad_price.price

    new_data = AdvertiseData(
        id=0,
        ulid="",
        author_id=user_id,
        transaction_id=0,
        title=input.title,
        url=input.url,
        content=input.content,
        image=save_advertise_upload(image, user.user.ulid),
        video=save_upload(video_content, MediaUpload.ADVERTISE, user.user.ulid) if video_content is not None else "",
        type=input.type,
        format=format,
        gender=input.gender if is_all else AdGender.ALL,
        status=AdStatus.PENDING if is_all else AdStatus.ACTIVE,
        price=price,
        weeks=input.weeks if is_all else 0,
        play_amount=0,
        click_amount=0,
        impression=0,
        view_count=0,
        is_published=input.is_published,
        ends_on=None if is_all else input.ends_on,
        deleted_at=None,
        created_at=datetime.min,
        updated_at=datetime.min,
        regions=input.regions if is_all else [],
        ages=input.ages if is_all else [],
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
def get_advertises_me(user_id: int, search: str, advertise_type: AdType | None = None, page: PageOption = PageOption(limit=AD_PAGE_SIZE)) -> Result[tuple[list[AdvertiseData], int], FatalError]:
    repo = injector.get(AdvertiseInterface)
    filter = FilterOption(search=search, owner_id=user_id, advertise_type=advertise_type)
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
    data: list[AdvertiseData] = []
    for obj in objs:
        click_count_ret = get_ad_click_count_data(obj)
        if click_count_ret.is_err:
            return Result.err(click_count_ret.err_value)

        click_count = click_count_ret.ok_value
        data.append(replace(obj,
            image=create_url(obj.image),
            video=create_url(obj.video),
            view_count=click_count,
        ))

    return Result.ok((data, total))


@Result.shield_exception()
def get_personal_advertises(user_ulid: str) -> Result[tuple[list[AdvertiseData], dict[int, AuthorDTO]], FatalError]:
    user_ret = get_user_data(ulid=user_ulid)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.info("not found", user_ulid=user_ulid)
        return Result.ok(([], {}))

    plan = get_plan(user.user_plan.plan)
    max_count = plan.max_ad if plan is not None else 0
    if max_count <= 0:
        return Result.ok(([], {}))

    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(FilterOption(owner_id=user.user.id, is_published=True), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.ok(([], {}))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    today = timezone.localdate()
    active = [o for o in objs if is_active(o, today)]
    if len(active) == 0:
        return Result.ok(([], {}))

    sample_size = min(max_count, len(active))
    picked = random.sample(active, sample_size)
    author_map_ret = get_author_map_data(list({a.author_id for a in picked}))
    if author_map_ret.is_err:
        return Result.err(author_map_ret.err_value)

    author_map = author_map_ret.ok_value
    data = [replace(a, image=create_url(a.image), video=create_url(a.video)) for a in picked]
    return Result.ok((data, author_map))


@Result.shield_exception()
def get_global_advertises(user_id: int | None, is_video: bool, ip_address: str) -> Result[tuple[list[AdvertiseData], dict[int, AuthorDTO], bool], FatalError]:
    is_advertise = True
    region = None
    gender = AdGender.ALL
    age = None
    today = timezone.localdate()
    if user_id is not None:
        user_ret = get_user_data(user_id=user_id)
        if user_ret.is_err:
            return Result.err(user_ret.err_value)

        user = user_ret.ok_value
        plan = get_plan(user.user_plan.plan) if user is not None else None
        if user is not None and plan is not None and plan.is_hide_global_ad and not user.custom.is_ad_shown:
            is_advertise = False
        if user is not None:
            region = prefecture_region(user.profile.country, user.profile.prefecture)
            gender = gender_ad_gender(GenderType(user.profile.gender))
            age = born_on_age_group(user.profile.born_on, today)

    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(FilterOption(is_published=True, advertise_type=AdType.ALL, status=AdStatus.ACTIVE, ends_on=today), SortOption(), PageOption())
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
    targets = [a for a in targets if a.gender in (AdGender.ALL, gender)]
    targets = [a for a in targets if age in a.ages] if age is not None else [a for a in targets if set(a.ages) == set(AgeGroup)]
    if is_video:
        play_count_ret = get_ad_play_count_data(user_id, ip_address)
        if play_count_ret.is_err:
            return Result.err(play_count_ret.err_value)

        play_count = play_count_ret.ok_value
        targets = [a for a in targets if a.video != "" and play_count[a.id] < AD_PLAY_LIMIT]
    picked = sorted(targets, key=lambda a: (ad_pace(a, today), random.random()))[:GLOBAL_AD_LIMIT]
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
def get_advertise_me(user_id: int, ulid: str) -> Result[AdvertiseData, FindError]:
    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, owner_id=user_id), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", ulid=ulid, user_id=user_id)
        return Result.err(NotFoundError("error.adNotFound"))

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
def update_advertise(user_id: int, ulid: str, input: AdvertiseUpdateDTO, image: UploadedFile | None, video: UploadedFile | None) -> Result[None, InputError]:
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
    if obj.type == AdType.ONE and input.ends_on is None:
        return Result.err(ValidationError("error.adPeriodRequired"))

    duration = probe_upload(video, probe_duration) if video is not None else 0.0
    if video is not None and not 0 < duration <= ad_video_max_seconds(obj.type):
        log.info("video too long", ulid=ulid, duration=duration)
        return Result.err(ValidationError("error.adVideoTooLong"))

    video_content = None
    if video is not None:
        convert_ret = convert_ad_upload(video)
        if convert_ret.is_err:
            return Result.err(convert_ret.err_value)

        video_content = convert_ret.ok_value

    format = ad_format(duration) if video is not None else obj.format
    if obj.type == AdType.ALL and obj.status == AdStatus.ACTIVE and format_rate(format) > format_rate(obj.format):
        log.info("format exceeded", ulid=ulid, format=format.value, paid_format=obj.format.value)
        return Result.err(ValidationError("error.adFormatExceeded"))

    currency = obj.price.currency
    if obj.type == AdType.ALL and obj.status == AdStatus.ACTIVE and regions_price(input.regions, currency).amount > regions_price(obj.regions, currency).amount:
        log.info("regions exceeded", ulid=ulid, regions=[r.value for r in input.regions], paid_regions=[r.value for r in obj.regions])
        return Result.err(ValidationError("error.adRegionsExceeded"))

    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", user_id=user_id)
        return Result.err(NotFoundError("error.saveFailed"))

    price = obj.price
    if obj.type == AdType.ALL and obj.status == AdStatus.PENDING:
        price_ret = get_ad_price_data(obj.weeks, format, input.regions, currency)
        if price_ret.is_err:
            return Result.err(price_ret.err_value)

        ad_price = price_ret.ok_value
        price = ad_price.price

    update_data = replace(obj,
        title=input.title,
        url=input.url,
        content=input.content,
        format=format,
        gender=input.gender if obj.type == AdType.ALL else AdGender.ALL,
        price=price,
        regions=input.regions if obj.type == AdType.ALL else [],
        ages=input.ages if obj.type == AdType.ALL else [],
        is_published=input.is_published,
        ends_on=input.ends_on if obj.type == AdType.ONE else obj.ends_on,
    )
    if image is not None:
        update_data = replace(update_data, image=save_advertise_upload(image, user.user.ulid))
    if video_content is not None:
        update_data = replace(update_data, video=save_upload(video_content, MediaUpload.ADVERTISE, user.user.ulid))

    save_ret = repo.bulk_save([update_data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_advertises(user_id: int, ulids: list[str]) -> Result[None, FindError]:
    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(FilterOption(ulids=ulids, owner_id=user_id), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) != len(set(ulids)):
        log.warning("not found", ulids=ulids, user_id=user_id)
        return Result.err(NotFoundError("error.deleteFailed"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    deleted_at = timezone.now()
    save_ret = repo.bulk_save([replace(o, deleted_at=deleted_at) for o in objs])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def cancel_advertise(user_id: int, ulid: str) -> Result[None, InputError]:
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
    if obj.type != AdType.ALL or obj.status != AdStatus.PENDING:
        log.warning("not pending", ulid=ulid, type=obj.type.value, status=obj.status.value)
        return Result.err(ValidationError("error.adAlreadyPaid"))

    save_ret = repo.bulk_save([replace(obj, status=AdStatus.CANCELED)])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def increment_advertise_view(ulid: str, ip_address: str) -> Result[int, FindError]:
    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, is_published=True), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.adNotFound"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    view_count_ret = atomic_result(lambda: save_view_count_data(obj.id, obj.view_count, ip_address))
    if view_count_ret.is_err:
        return Result.err(view_count_ret.err_value)

    view_count = view_count_ret.ok_value
    return Result.ok(view_count)


@Result.shield_exception()
def create_advertise_log(user_id: int | None, ulid: str, media_type: MediaType, media_ulid: str, type: AdLogType, source: AdLogSource, ip_address: str) -> Result[None, FindError]:
    if source == AdLogSource.VIDEO and media_type != MediaType.VIDEO or type == AdLogType.PLAY and source != AdLogSource.VIDEO:
        log.warning("source mismatch", media_type=media_type.value, type=type.value, source=source.value)
        return Result.ok(None)

    repo = injector.get(AdvertiseInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, is_published=True, advertise_type=AdType.ALL, status=AdStatus.ACTIVE, ends_on=timezone.localdate()), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.adNotFound"))

    media_repo = get_media_repository(media_type)
    media_ids_ret = media_repo.get_ids(MediaFilterOption(ulid=media_ulid, is_published=True), MediaSortOption(), MediaPageOption(limit=1))
    if media_ids_ret.is_err:
        return Result.err(media_ids_ret.err_value)

    media_ids = media_ids_ret.ok_value
    medias_ret = media_repo.bulk_get(media_ids)
    if medias_ret.is_err:
        return Result.err(medias_ret.err_value)

    medias = medias_ret.ok_value
    if len(medias) == 0:
        log.info("not found", media_type=media_type.value, media_ulid=media_ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    media = medias[0]
    if media.channel.owner.id == user_id:
        return Result.ok(None)

    for _ in range(AD_LOG_ATTEMPTS):
        save_ret = atomic_result(lambda: save_ad_log_data(ids[0], media_analytics_data(media_type, media), user_id, type, source, ip_address))
        if save_ret.is_err:
            return Result.err(save_ret.err_value)

        is_saved = save_ret.ok_value
        if is_saved:
            return Result.ok(None)

    log.error("save conflicted", ulid=ulid, media_ulid=media_ulid, type=type.value)
    return Result.ok(None)


@Result.shield_exception()
def get_advertise_report(user_id: int, ulid: str) -> Result[AdvertiseReportDTO, FindError]:
    obj_ret = get_advertise_me(user_id, ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj.type != AdType.ALL:
        log.info("report not supported", ulid=ulid, user_id=user_id)
        return Result.err(NotFoundError("error.adNotFound"))

    report_ret = get_ad_report_data(obj)
    if report_ret.is_err:
        return Result.err(report_ret.err_value)

    return Result.ok(report_ret.ok_value)


@Result.shield_exception()
def get_ad_price(user_id: int, weeks: int, format: AdFormat, regions: list[Region]) -> Result[AdvertisePriceDTO, InputError]:
    if weeks not in AD_WEEKS:
        return Result.err(ValidationError("error.adWeeksInvalid"))

    if len(regions) == 0:
        return Result.err(ValidationError("error.adRegionsRequired"))

    user_ret = get_user_data(user_id=user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user = user_ret.ok_value
    if user is None:
        log.error("not found", user_id=user_id)
        return Result.err(NotFoundError("error.userNotFound"))

    currency = country_currency(user.profile.country)
    price_ret = get_ad_price_data(weeks, format, regions, currency)
    if price_ret.is_err:
        return Result.err(price_ret.err_value)

    ad_price = price_ret.ok_value
    return Result.ok(ad_price)
