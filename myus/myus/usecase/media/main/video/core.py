import math
from dataclasses import replace
from datetime import datetime
from ninja import UploadedFile
from django.utils import timezone
from myus.domain.media.common import MEDIA_PAGE_SIZE, FilterOption, PageOption, SortOption
from myus.domain.media.validation import validate_published_at, update_published_at
from myus.domain.media.video.data import VideoData
from myus.domain.media.video.interface import VideoInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, ForbiddenError, NotFoundError, Result, ValidateError, ValidationError, WriteError
from myus.utils.constants.upload import UPLOAD_MAX_PART_COUNT, UPLOAD_MAX_PART_URLS, UPLOAD_PART_SIZE, MultipartUploadData
from myus.utils.enum.media import CommentType, EncodeStatus, MediaSort, MediaType
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.enum.upload import ImageUpload, MediaUpload
from myus.utils.functions.common import create_url
from myus.utils.functions.encoder import start_encoder
from myus.utils.functions.file import create_upload_part_url, create_upload_token, file_extension, read_upload_token, start_multipart_upload, video_path, delete_stored_files, delete_video_files, public_storage
from myus.utils.functions.map import comment_type_no_map
from myus.utils.functions.media import save_upload, upload_rule, validate_uploads
from myus.utils.functions.transaction import atomic_result
from .convert import create_video_data, save_video_data, delete_video_data, save_uploaded_video_data
from .dto import VideoCreateDTO, VideoUploadCreateDTO, VideoUploadPartDTO, VideoDetailDTO, VideoUploadDTO, VideoUpdateDTO
from ...collection.series.convert import get_media_series_data
from ...common import media_sort_type, get_media_user_data
from ...dto import MediaCreateDTO
from ...interaction.comment.convert import get_comments_data
from ....like.convert import is_media_liked_data
from ...metadata.category.convert import get_category_data
from ....channel.core import get_channel_data
from ....notification.convert import create_publish_notification_data
from ....payment.membership.convert import get_channel_member_data, check_limited_data
from ....payment.subscription.convert import get_video_max_size_data, get_video_ad_off_data


@Result.shield_exception()
def create_video(user_id: int, input: VideoCreateDTO, thumbnail: UploadedFile) -> Result[MediaCreateDTO, WriteError]:
    published_at_ret = validate_published_at(input.published_at, timezone.localtime())
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    upload_ret = validate_uploads([(thumbnail, ImageUpload.VIDEO)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    channel_ret = get_channel_data(input.channel_ulid)
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    channel = channel_ret.ok_value
    if channel is None:
        return Result.err(NotFoundError("error.channelNotFound"))

    if channel.owner.id != user_id:
        log.warning("owner mismatch", channel_ulid=channel.ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.createFailed"))

    if input.is_limited:
        limited_ret = check_limited_data(user_id, channel)
        if limited_ret.is_err:
            return Result.err(limited_ret.err_value)

    ad_off_ret = get_video_ad_off_data(user_id)
    if ad_off_ret.is_err:
        return Result.err(ad_off_ret.err_value)

    is_ad_off = ad_off_ret.ok_value
    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value
    uploaded_ret = save_uploaded_video_data(input.video_upload, user_id)
    if uploaded_ret.is_err:
        return Result.err(uploaded_ret.err_value)

    uploaded_path = uploaded_ret.ok_value

    new_data = VideoData(
        id=0,
        ulid="",
        title=input.title,
        content=input.content,
        thumbnail=save_upload(thumbnail, ImageUpload.VIDEO, channel.ulid),
        video=uploaded_path,
        convert="",
        encode_status=EncodeStatus.ENCODING,
        is_ad_shown=input.is_ad_shown or not is_ad_off,
        view_count=0,
        like_count=0,
        is_limited=input.is_limited,
        is_published=input.is_published,
        published_at=input.published_at,
        created_at=datetime.min,
        updated_at=datetime.min,
        channel=channel,
        category=category_data,
        hashtags=[],
    )

    repo = injector.get(VideoInterface)
    create_ret = atomic_result(lambda: create_video_data(new_data))
    if create_ret.is_err:
        return Result.err(create_ret.err_value)

    start_encoder()

    new_id = create_ret.ok_value
    objs_ret = repo.bulk_get([new_id])
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]

    return Result.ok(MediaCreateDTO(ulid=obj.ulid))


@Result.shield_exception()
def start_video_upload(user_id: int, input: VideoUploadCreateDTO) -> Result[VideoUploadDTO, WriteError]:
    rule = upload_rule(MediaUpload.VIDEO)
    extension = file_extension(input.filename)
    if extension not in rule.extensions or not input.content_type.startswith(rule.content_type_prefix):
        log.warning("unsupported type", extension=extension, content_type=input.content_type)
        return Result.err(ValidationError("error.fileTypeInvalid"))

    max_size_ret = get_video_max_size_data(user_id)
    if max_size_ret.is_err:
        return Result.err(max_size_ret.err_value)

    max_size = max_size_ret.ok_value
    if input.size <= 0 or input.size > max_size:
        log.warning("too large", size=input.size, max_size=max_size)
        return Result.err(ValidationError("error.fileTooLarge"))

    channel_ret = get_channel_data(input.channel_ulid)
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    channel = channel_ret.ok_value
    if channel is None:
        return Result.err(NotFoundError("error.channelNotFound"))

    if channel.owner.id != user_id:
        log.warning("owner mismatch", channel_ulid=channel.ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.uploadFailed"))

    path = video_path(MediaUpload.VIDEO, channel.ulid, extension)
    upload_id = start_multipart_upload(path, input.content_type)
    token = create_upload_token(MultipartUploadData(path=path, upload_id=upload_id, user_id=user_id))
    part_count = math.ceil(input.size / UPLOAD_PART_SIZE)
    return Result.ok(VideoUploadDTO(token=token, part_size=UPLOAD_PART_SIZE, part_count=part_count))


@Result.shield_exception()
def get_video_upload_part_urls(user_id: int, input: VideoUploadPartDTO) -> Result[list[str], ValidateError]:
    data = read_upload_token(input.token)
    if data is None or data.user_id != user_id:
        log.warning("invalid token", user_id=user_id)
        return Result.err(ValidationError("error.uploadFailed"))

    if len(input.part_numbers) == 0 or len(input.part_numbers) > UPLOAD_MAX_PART_URLS or any(n < 1 or n > UPLOAD_MAX_PART_COUNT for n in input.part_numbers):
        log.warning("invalid part numbers", user_id=user_id, count=len(input.part_numbers))
        return Result.err(ValidationError("error.uploadFailed"))

    return Result.ok([create_upload_part_url(data.path, data.upload_id, n) for n in input.part_numbers])


@Result.shield_exception()
def get_videos(id: int = 0, owner_id: int = 0, channel_id: int = 0, user_id: int | None = None, media_ids: list[int] | None = None, search: str = "", sort: MediaSort = MediaSort.RECOMMEND, limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[VideoData], int], FatalError]:
    repo = injector.get(VideoInterface)
    if media_ids is not None and len(media_ids) == 0:
        return Result.ok(([], 0))

    filter = FilterOption(exclude_id=id, ids=media_ids or [], search=search, is_published=True, owner_id=owner_id, channel_id=channel_id, is_trending=sort == MediaSort.TRENDING)
    count_ret = repo.count(filter)
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    total = count_ret.ok_value
    ids_ret = repo.get_ids(filter, SortOption(sort_type=media_sort_type(sort), user_id=user_id), PageOption(limit=limit, offset=offset))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if media_ids is not None:
        id_set = set(ids)
        ids = [i for i in media_ids if i in id_set]

    objs_ret = repo.bulk_get(ids=ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value

    data = [replace(o,
        thumbnail=create_url(o.thumbnail),
        video=create_url(o.video),
        convert=create_url(o.convert),
    ) for o in objs]

    return Result.ok((data, total))


@Result.shield_exception()
def get_video_detail(user_id: int | None, ulid: str, is_published: bool = True) -> Result[VideoDetailDTO, FindError]:
    repo = injector.get(VideoInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, is_published=is_published), SortOption(), PageOption(limit=1))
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

    ad_off_ret = get_video_ad_off_data(obj.channel.owner.id)
    if ad_off_ret.is_err:
        return Result.err(ad_off_ret.err_value)

    is_ad_off = ad_off_ret.ok_value
    type_no = comment_type_no_map(CommentType.VIDEO)
    comments_ret = get_comments_data(type_no=type_no, object_id=obj.id, user_id=user_id)
    if comments_ret.is_err:
        return Result.err(comments_ret.err_value)

    comments = comments_ret.ok_value
    is_like = False
    if user_id is not None:
        like_ret = is_media_liked_data(MediaType.VIDEO, obj.id, user_id)
        if like_ret.is_err:
            return Result.err(like_ret.err_value)

        is_like = like_ret.ok_value

    member_ret = get_channel_member_data(obj.channel, user_id)
    if member_ret.is_err:
        return Result.err(member_ret.err_value)

    is_member = member_ret.ok_value
    media_user_ret = get_media_user_data(is_like, is_member, obj.channel.id, user_id)
    if media_user_ret.is_err:
        return Result.err(media_user_ret.err_value)

    media_user = media_user_ret.ok_value
    is_shown = not obj.is_limited or is_member
    series_ret = get_media_series_data(MediaType.VIDEO, obj.id)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    series = series_ret.ok_value
    data =VideoDetailDTO(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        thumbnail=create_url(obj.thumbnail),
        video=create_url(obj.video) if is_shown else "",
        convert=create_url(obj.convert) if is_shown else "",
        is_ad_shown=obj.is_ad_shown or not is_ad_off,
        view_count=obj.view_count,
        like_count=obj.like_count,
        is_limited=obj.is_limited,
        is_published=obj.is_published,
        published_at=obj.published_at,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        channel=obj.channel,
        hashtags=obj.hashtags,
        mediaUser=media_user,
        series=series,
        comments=comments,
    )

    return Result.ok(data)


@Result.shield_exception()
def get_videos_me(user_id: int, search: str, channel_ulid: str = "", limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[VideoData], int], FatalError]:
    repo = injector.get(VideoInterface)
    filter = FilterOption(search=search, owner_id=user_id, channel_ulid=channel_ulid)
    count_ret = repo.count(filter)
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    total = count_ret.ok_value
    ids_ret = repo.get_ids(filter, SortOption(), PageOption(limit=limit, offset=offset))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids=ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value

    data = [replace(o,
        thumbnail=create_url(o.thumbnail),
        video=create_url(o.video),
        convert=create_url(o.convert),
    ) for o in objs]

    return Result.ok((data, total))


@Result.shield_exception()
def get_video_me(user_id: int, ulid: str) -> Result[VideoData, FindError]:
    repo = injector.get(VideoInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, owner_id=user_id), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.info("not found", ulid=ulid, user_id=user_id)
        return Result.err(NotFoundError("error.mediaNotFound"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    return Result.ok(replace(obj,
        thumbnail=create_url(obj.thumbnail),
        video=create_url(obj.video),
        convert=create_url(obj.convert),
    ))


@Result.shield_exception()
def update_video(user_id: int, ulid: str, input: VideoUpdateDTO, thumbnail: UploadedFile | None = None) -> Result[None, WriteError]:
    upload_ret = validate_uploads([(thumbnail, ImageUpload.VIDEO)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    repo = injector.get(VideoInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        log.warning("not found", ulid=ulid)
        return Result.err(NotFoundError("error.saveFailed"))

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    owner_id = obj.channel.owner.id
    if owner_id != user_id:
        log.error("owner mismatch", ulid=ulid, user_id=user_id, owner_id=owner_id)
        return Result.err(ForbiddenError("error.saveFailed"))

    if input.is_limited and not obj.is_limited:
        limited_ret = check_limited_data(user_id, obj.channel)
        if limited_ret.is_err:
            return Result.err(limited_ret.err_value)

    published_at_ret = update_published_at(obj.published_at, input.published_at, timezone.localtime())
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    published_at = published_at_ret.ok_value

    ad_off_ret = get_video_ad_off_data(user_id)
    if ad_off_ret.is_err:
        return Result.err(ad_off_ret.err_value)

    is_ad_off = ad_off_ret.ok_value
    update_data = replace(obj, title=input.title, content=input.content, is_limited=input.is_limited, is_published=input.is_published, published_at=published_at, is_ad_shown=input.is_ad_shown or not is_ad_off)
    if thumbnail is not None:
        update_data = replace(update_data, thumbnail=save_upload(thumbnail, ImageUpload.VIDEO, obj.channel.ulid))
    if input.video_upload != "":
        if obj.encode_status != EncodeStatus.FAILED:
            log.warning("not encode failed", ulid=ulid)
            return Result.err(ValidationError("error.saveFailed"))
        uploaded_ret = save_uploaded_video_data(input.video_upload, user_id)
        if uploaded_ret.is_err:
            return Result.err(uploaded_ret.err_value)

        uploaded_path = uploaded_ret.ok_value
        update_data = replace(update_data, video=uploaded_path, convert="", encode_status=EncodeStatus.ENCODING)

    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    save_ret = atomic_result(lambda: save_video_data(replace(update_data, category=category_data)))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    if thumbnail is not None:
        delete_stored_files([obj.thumbnail], public_storage())

    if update_data.video != obj.video:
        delete_video_files(obj.video)
        start_encoder()

    if not obj.is_published and input.is_published and obj.convert != "":
        notification_ret = create_publish_notification_data(user_id, NotificationTypeNo.VIDEO, obj.id, NotificationObjectType.VIDEO)
        if notification_ret.is_err:
            log.error("create failed", error=notification_ret.err_value.message, object_type=NotificationObjectType.VIDEO.value, object_id=obj.id)

    return Result.ok(None)


@Result.shield_exception()
def delete_videos(user_id: int, ulids: list[str]) -> Result[None, FindError]:
    repo = injector.get(VideoInterface)
    ids_ret = repo.get_ids(FilterOption(ulids=ulids, owner_id=user_id), SortOption(), PageOption(limit=len(ulids)))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    delete_ids = ids_ret.ok_value
    if len(delete_ids) != len(set(ulids)):
        log.warning("not found or owner mismatch", ulids=ulids, user_id=user_id)
        return Result.err(NotFoundError("error.deleteFailed"))

    objs_ret = repo.bulk_get(delete_ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    delete_ret = atomic_result(lambda: delete_video_data(delete_ids))
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    delete_stored_files([obj.thumbnail for obj in objs], public_storage())
    for obj in objs:
        delete_video_files(obj.video)
        delete_video_files(obj.convert)

    return Result.ok(None)
