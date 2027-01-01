import math
from dataclasses import replace
from datetime import datetime
from ninja import UploadedFile
from django.utils import timezone
from myus.domain.live.interface import LiveInterface
from myus.domain.media.video.live.interface import FilterOption as VideoLiveFilterOption
from myus.domain.media.common import MEDIA_PAGE_SIZE, FilterOption, PageOption, SortOption
from myus.domain.media.validation import validate_published_at
from myus.domain.media.video.data import VideoData
from myus.domain.media.video.interface import VideoInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, ForbiddenError, NotFoundError, Result, ValidateError, ValidationError, WriteError
from myus.utils.constants.upload import UPLOAD_MAX_PART_COUNT, UPLOAD_MAX_PART_URLS, UPLOAD_PART_SIZE, MultipartUploadData
from myus.utils.enum.media import CommentType, EncodeStatus, MediaColumn, MediaSort, MediaType, VideoType
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.enum.upload import ImageUpload, MediaUpload
from myus.utils.functions.common import create_url
from myus.utils.functions.encoder import start_encoder
from myus.utils.functions.file import create_upload_part_url, create_upload_token, file_extension, read_upload_token, start_multipart_upload, video_path, delete_video_files, public_storage, delete_thumbnails, create_thumbnail_url
from myus.utils.functions.map import comment_type_no_map
from myus.utils.functions.media import upload_rule, validate_uploads
from myus.utils.functions.transaction import atomic_result
from .convert import create_video_data, save_video_data, delete_video_data, save_uploaded_video_data, save_video_thumbnail
from .dto import VideoCreateDTO, VideoUploadCreateDTO, VideoUploadPartDTO, VideoDetailDTO, VideoUploadDTO, VideoUpdateDTO
from ...collection.series.convert import get_media_series_data
from ...common import media_filter_option, media_sort_option, media_sort_type, get_media_user_data
from ...dto import MediaFilterDTO, MediaCreateDTO
from ...interaction.comment.convert import get_comments_data
from ...metadata.category.convert import get_category_data
from ....channel.core import get_channel_data
from ....live.convert import delete_live_channel_data, get_video_live_data
from ....notification.convert import create_publish_notification_data
from ....payment.membership.convert import check_limited_data
from ....payment.subscription.convert import get_plan_data


@Result.shield_exception()
def create_video(user_id: int, input: VideoCreateDTO, thumbnail: UploadedFile) -> Result[MediaCreateDTO, WriteError]:
    published_at_ret = validate_published_at(None, input.published_at, timezone.localtime())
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

    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value
    uploaded_ret = save_uploaded_video_data(input.video_upload, user_id, input.type)
    if uploaded_ret.is_err:
        return Result.err(uploaded_ret.err_value)

    uploaded_path = uploaded_ret.ok_value

    new_data = VideoData(
        id=0,
        ulid="",
        title=input.title,
        content=input.content,
        type=input.type,
        thumbnail=save_video_thumbnail(thumbnail, channel.ulid, input.type),
        video=uploaded_path,
        convert="",
        encode_status=EncodeStatus.ENCODING,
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
        live=None,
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

    plan_ret = get_plan_data(user_id)
    if plan_ret.is_err:
        return Result.err(plan_ret.err_value)

    plan = plan_ret.ok_value
    max_size = plan.max_video_size if plan is not None else 0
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
def get_videos(id: int = 0, owner_id: int = 0, channel_id: int = 0, user_id: int | None = None, media_ids: list[int] | None = None, type: VideoType | None = None, search: str = "", sort: MediaSort = MediaSort.RECOMMEND, limit: int = MEDIA_PAGE_SIZE, offset: int = 0, input: MediaFilterDTO | None = None) -> Result[tuple[list[VideoData], int], FatalError]:
    repo = injector.get(VideoInterface)
    if media_ids is not None and len(media_ids) == 0:
        return Result.ok(([], 0))

    filter = media_filter_option(FilterOption(exclude_id=id, ids=media_ids or [], search=search, type=type, is_published=True, owner_id=owner_id, channel_id=channel_id, is_trending=sort == MediaSort.TRENDING), input)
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
        thumbnail=create_thumbnail_url(o.thumbnail),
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

    type_no = comment_type_no_map(CommentType.VIDEO)
    comments_ret = get_comments_data(type_no=type_no, object_id=obj.id, user_id=user_id)
    if comments_ret.is_err:
        return Result.err(comments_ret.err_value)

    comments = comments_ret.ok_value
    media_user_ret = get_media_user_data(MediaType.VIDEO, obj.id, obj.channel, user_id)
    if media_user_ret.is_err:
        return Result.err(media_user_ret.err_value)

    media_user = media_user_ret.ok_value
    is_shown = not obj.is_limited or media_user.is_member
    series_ret = get_media_series_data(MediaType.VIDEO, obj.id)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    series = series_ret.ok_value
    data =VideoDetailDTO(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        type=obj.type,
        thumbnail=create_url(obj.thumbnail),
        video=create_url(obj.video) if is_shown else "",
        convert=create_url(obj.convert) if is_shown else "",
        view_count=obj.view_count,
        like_count=obj.like_count,
        is_limited=obj.is_limited,
        is_published=obj.is_published,
        published_at=obj.published_at,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        channel=obj.channel,
        category=obj.category,
        hashtags=obj.hashtags,
        mediaUser=media_user,
        series=series,
        comments=comments,
    )

    return Result.ok(data)


@Result.shield_exception()
def get_videos_me(user_id: int, type: VideoType, search: str, channel_ulid: str = "", category_ulid: str = "", is_limited: bool | None = None, is_published: bool | None = None, column: MediaColumn | None = None, is_asc: bool = False, limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[VideoData], int], FatalError]:
    repo = injector.get(VideoInterface)
    filter = FilterOption(search=search, type=type, owner_id=user_id, channel_ulid=channel_ulid, category_ulid=category_ulid, is_limited=is_limited, is_published_setting=is_published)
    count_ret = repo.count(filter)
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    total = count_ret.ok_value
    ids_ret = repo.get_ids(filter, media_sort_option(column, is_asc), PageOption(limit=limit, offset=offset))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids=ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value

    data = [replace(o,
        thumbnail=create_thumbnail_url(o.thumbnail),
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

    published_at_ret = validate_published_at(obj.published_at, input.published_at, timezone.localtime())
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    published_at = published_at_ret.ok_value

    update_data = replace(obj, title=input.title, content=input.content, is_limited=input.is_limited, is_published=input.is_published, published_at=published_at)
    if thumbnail is not None:
        update_data = replace(update_data, thumbnail=save_video_thumbnail(thumbnail, obj.channel.ulid, obj.type))
    if input.video_upload != "":
        if obj.encode_status != EncodeStatus.FAILED:
            log.warning("not encode failed", ulid=ulid)
            return Result.err(ValidationError("error.saveFailed"))
        uploaded_ret = save_uploaded_video_data(input.video_upload, user_id, obj.type)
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
        delete_thumbnails([obj.thumbnail], public_storage())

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
    links_ret = get_video_live_data(VideoLiveFilterOption(video_ids=delete_ids))
    if links_ret.is_err:
        return Result.err(links_ret.err_value)

    live_ids = [link.live_id for link in links_ret.ok_value]
    live_repo = injector.get(LiveInterface)
    lives_ret = live_repo.bulk_get(live_ids)
    if lives_ret.is_err:
        return Result.err(lives_ret.err_value)

    lives = lives_ret.ok_value
    delete_ret = atomic_result(lambda: delete_video_data(delete_ids))
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    delete_thumbnails([obj.thumbnail for obj in objs], public_storage())
    for obj in objs:
        delete_video_files(obj.video)
        delete_video_files(obj.convert)

    for live in lives:
        if live.archived_at is None:
            channel_ret = delete_live_channel_data(live.channel_arn)
            if channel_ret.is_err:
                log.error("delete failed", error=channel_ret.err_value.message, live_id=live.id)

    delete_live_ret = live_repo.bulk_delete(live_ids)
    if delete_live_ret.is_err:
        return Result.err(delete_live_ret.err_value)

    return Result.ok(None)
