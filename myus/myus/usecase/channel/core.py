from dataclasses import replace
from datetime import datetime, timezone
from ninja import UploadedFile
from myus.domain.channel.data import ChannelData, ChannelOwnerData
from myus.domain.channel.interface import ChannelInterface, FilterOption, PageOption, SortOption
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, Result, ValidateError, ValidationError, WriteError
from myus.utils.enum.payment import ProductStatus, ProductType
from myus.utils.enum.upload import ImageUpload
from myus.utils.functions.common import new_ulid
from myus.utils.functions.media import save_avatar_upload, validate_uploads
from .convert import save_channel_data
from .dto import ChannelDTO
from ..product.convert import get_product_data


@Result.shield_exception()
def get_channel_data(ulid: str) -> Result[ChannelData | None, FatalError]:
    if len(ulid) == 0:
        return Result.ok(None)

    repo = injector.get(ChannelInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.warning("not found", ulid=ulid)
        return Result.ok(None)

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    data = objs[0]
    return Result.ok(data)


@Result.shield_exception()
def get_user_channels(owner_id: int, is_archived: bool | None = None) -> Result[list[ChannelData], FatalError]:
    repo = injector.get(ChannelInterface)
    ids_ret = repo.get_ids(FilterOption(owner_id=owner_id, is_archived=is_archived), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", owner_id=owner_id)
        return Result.ok([])

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs)


@Result.shield_exception()
def create_user_channel(user_id: int, input: ChannelDTO, avatar_file: UploadedFile) -> Result[str, ValidateError]:
    upload_ret = validate_uploads([(avatar_file, ImageUpload.CHANNEL)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    repo = injector.get(ChannelInterface)
    ulid = new_ulid()
    avatar = save_avatar_upload(avatar_file, ImageUpload.CHANNEL, ulid) if avatar_file else ""

    data = ChannelData(
        id=0,
        ulid=ulid,
        avatar=avatar,
        name=input.name,
        description=input.description,
        subscriber_count=0,
        is_default=False,
        archived_at=None,
        created_at=datetime.now(timezone.utc),
        owner=ChannelOwnerData(id=user_id, ulid="", nickname="", avatar="", banned_at=None),
    )

    ret = repo.bulk_save([data])
    if ret.is_err:
        return Result.err(ret.err_value)

    return Result.ok(ulid)


@Result.shield_exception()
def update_user_channel(user_id: int, ulid: str, input: ChannelDTO, avatar_file: UploadedFile) -> Result[None, WriteError]:
    upload_ret = validate_uploads([(avatar_file, ImageUpload.CHANNEL)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    obj_ret = get_channel_data(ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.saveFailed"))

    if obj.owner.id != user_id:
        log.error("owner mismatch", ulid=ulid, user_id=user_id, owner_id=obj.owner.id)
        return Result.err(ForbiddenError("error.saveFailed"))

    avatar = save_avatar_upload(avatar_file, ImageUpload.CHANNEL, obj.ulid) if avatar_file else obj.avatar
    update_data = replace(obj, avatar=avatar, name=input.name, description=input.description)
    save_ret = save_channel_data(update_data)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def archive_user_channel(user_id: int, ulid: str, is_archived: bool) -> Result[None, WriteError]:
    obj_ret = get_channel_data(ulid)
    if obj_ret.is_err:
        return Result.err(obj_ret.err_value)

    obj = obj_ret.ok_value
    if obj is None:
        return Result.err(NotFoundError("error.channelNotFound"))

    if obj.owner.id != user_id:
        log.error("owner mismatch", ulid=ulid, user_id=user_id, owner_id=obj.owner.id)
        return Result.err(ForbiddenError("error.saveFailed"))

    if is_archived and obj.is_default:
        return Result.err(ValidationError("error.channelArchiveDefault"))

    if is_archived:
        product_ret = get_product_data(ProductType.MEMBERSHIP, obj.id)
        if product_ret.is_err:
            return Result.err(product_ret.err_value)

        product = product_ret.ok_value
        if product is not None and product.status == ProductStatus.ON_SALE:
            return Result.err(ValidationError("error.channelArchiveMembership"))

    archived_at = (obj.archived_at or datetime.now(timezone.utc)) if is_archived else None
    save_ret = save_channel_data(replace(obj, archived_at=archived_at))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)
