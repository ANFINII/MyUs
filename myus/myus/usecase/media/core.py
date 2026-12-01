import math
from dataclasses import replace
from datetime import datetime
from ninja import UploadedFile
from django.utils import timezone
from myus.domain.media.audio.data import AudioData
from myus.domain.media.audio.interface import AudioInterface
from myus.domain.media.blog.data import BlogData
from myus.domain.media.blog.interface import BlogInterface
from myus.domain.media.chat.data import ChatData
from myus.domain.media.chat.interface import ChatInterface
from myus.domain.media.comic.data import ComicData
from myus.domain.media.comic.interface import ComicInterface
from myus.domain.media.common import MEDIA_PAGE_SIZE, FilterOption, PageOption, SortOption
from myus.domain.media.picture.data import PictureData
from myus.domain.media.picture.interface import PictureInterface
from myus.domain.media.validation import validate_published_at
from myus.domain.media.video.data import VideoData
from myus.domain.media.video.interface import VideoInterface
from myus.domain.payment.data import Money
from myus.domain.payment.product.validation import standard_price_max
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import AccessError, FatalError, FindError, ForbiddenError, NotFoundError, Result, ValidateError, ValidationError, WriteError
from myus.utils.constants.upload import UPLOAD_MAX_PART_COUNT, UPLOAD_MAX_PART_URLS, UPLOAD_PART_SIZE, MultipartUploadData
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsSource
from myus.utils.enum.media import CommentType, EncodeStatus, MediaSort, MediaType
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.enum.payment import ProductType
from myus.utils.enum.upload import ImageUpload, MediaUpload
from myus.utils.functions.common import create_url
from myus.utils.functions.file import complete_multipart_upload, create_comic_page_url, create_download_url, create_upload_part_url, create_upload_token, delete_stored_file, file_extension, get_uploaded_path, picture_storage, private_storage, read_upload_token, start_multipart_upload, stored_file_size, video_path
from myus.utils.functions.map import comment_type_no_map, prefecture_region
from myus.utils.functions.media import is_stored_media, save_picture_thumbnail, save_picture_upload, save_upload, upload_rule, validate_uploads
from myus.utils.functions.transaction import atomic_result
from ._convert import get_media_repository, media_sort_type, get_media_user_data, create_video_data, create_audio_data, create_blog_data, create_comic_data, create_picture_data, create_chat_data, save_view_count_data, convert_picture_upload
from ..analytics._convert import save_watch_data
from ..category._convert import get_category_data
from ..channel.core import get_channel_data
from ..comment._convert import get_comments_data
from ..media.dto import MediaCreateDTO, HomeDTO, VideoDetailDTO, AudioDetailDTO, BlogDetailDTO, ComicDetailDTO, PictureDetailDTO, ChatDetailDTO, VideoCreateDTO, AudioCreateDTO, BlogCreateDTO, ComicCreateDTO, PictureCreateDTO, ChatCreateDTO, VideoUploadCreateDTO, VideoUploadDTO, VideoUploadPartDTO, VideoUploadCompleteDTO
from ..message._convert import get_messages_data
from ..notification._convert import create_notification_data
from ..payment.membership._convert import get_channel_member_data, get_chat_joinable_data
from ..payment.product._convert import get_active_purchase_data, get_product_data, get_product_purchase_ids_data, get_purchase_ids_data
from ..payment.seller._convert import get_seller_currency_data
from ..payment.subscription._convert import get_video_max_size_data, get_video_ad_off_data, get_high_price_data
from ..series._convert import get_media_series_data
from ..user.core import get_user_data


@Result.shield_exception()
def create_video(user_id: int, input: VideoCreateDTO, image: UploadedFile) -> Result[MediaCreateDTO, WriteError]:
    published_at_ret = validate_published_at(input.published_at, timezone.localtime())
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    upload_ret = validate_uploads([(image, ImageUpload.VIDEO)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    uploaded_path = get_uploaded_path(input.video_upload, user_id)
    if uploaded_path == "":
        log.warning("upload not found", user_id=user_id)
        return Result.err(ValidationError("error.uploadFailed"))

    channel_ret = get_channel_data(input.channel_ulid)
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    channel = channel_ret.ok_value
    if channel is None:
        return Result.err(NotFoundError("error.channelNotFound"))

    if channel.owner.id != user_id:
        log.warning("owner mismatch", channel_ulid=channel.ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.createFailed"))

    ad_off_ret = get_video_ad_off_data(user_id)
    if ad_off_ret.is_err:
        return Result.err(ad_off_ret.err_value)

    is_ad_off = ad_off_ret.ok_value
    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    new_data = VideoData(
        id=0,
        ulid="",
        title=input.title,
        content=input.content,
        image=save_upload(image, ImageUpload.VIDEO, channel.ulid),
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
def complete_video_upload(user_id: int, input: VideoUploadCompleteDTO) -> Result[None, ValidateError]:
    data = read_upload_token(input.token)
    if data is None or data.user_id != user_id:
        log.warning("invalid token", user_id=user_id)
        return Result.err(ValidationError("error.uploadFailed"))

    max_size_ret = get_video_max_size_data(user_id)
    if max_size_ret.is_err:
        return Result.err(max_size_ret.err_value)

    max_size = max_size_ret.ok_value
    complete_multipart_upload(data.path, data.upload_id, input.parts)
    if stored_file_size(data.path) > max_size:
        log.warning("too large", path=data.path, max_size=max_size)
        delete_stored_file(data.path)
        return Result.err(ValidationError("error.fileTooLarge"))

    if not is_stored_media(data.path, MediaUpload.VIDEO):
        log.warning("unsupported format", path=data.path)
        delete_stored_file(data.path)
        return Result.err(ValidationError("error.fileTypeInvalid"))

    return Result.ok(None)


@Result.shield_exception()
def create_audio(user_id: int, input: AudioCreateDTO, audio: UploadedFile, image: UploadedFile | None = None) -> Result[MediaCreateDTO, WriteError]:
    published_at_ret = validate_published_at(input.published_at, timezone.localtime())
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    upload_ret = validate_uploads([(audio, MediaUpload.AUDIO), (image, ImageUpload.AUDIO)])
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

    audio_path = save_upload(audio, MediaUpload.AUDIO, channel.ulid)
    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    new_data = AudioData(
        id=0,
        ulid="",
        title=input.title,
        content=input.content,
        lyric=input.lyric,
        image=save_upload(image, ImageUpload.AUDIO, channel.ulid) if image is not None else "",
        audio=audio_path,
        gain=0.0,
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
        hires=None,
    )

    repo = injector.get(AudioInterface)
    create_ret = atomic_result(lambda: create_audio_data(new_data))
    if create_ret.is_err:
        return Result.err(create_ret.err_value)

    new_id = create_ret.ok_value
    objs_ret = repo.bulk_get([new_id])
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]

    return Result.ok(MediaCreateDTO(ulid=obj.ulid))


@Result.shield_exception()
def create_blog(user_id: int, input: BlogCreateDTO, image: UploadedFile) -> Result[MediaCreateDTO, WriteError]:
    published_at_ret = validate_published_at(input.published_at, timezone.localtime())
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    upload_ret = validate_uploads([(image, ImageUpload.BLOG)])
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

    price: Money | None = None
    if len(input.paid_text) > 0:
        currency_ret = get_seller_currency_data(user_id)
        if currency_ret.is_err:
            return Result.err(currency_ret.err_value)

        currency = currency_ret.ok_value
        if input.price > standard_price_max(ProductType.BLOG):
            high_price_ret = get_high_price_data(user_id)
            if high_price_ret.is_err:
                return Result.err(high_price_ret.err_value)

            is_high_price = high_price_ret.ok_value
            if not is_high_price:
                log.info("plan required", user_id=user_id, price=input.price)
                return Result.err(ForbiddenError("error.highPricePlanRequired"))

        price = Money(amount=input.price, currency=currency)

    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    new_data = BlogData(
        id=0,
        ulid="",
        title=input.title,
        content=input.content,
        richtext=input.richtext,
        paid_text=input.paid_text,
        image=save_upload(image, ImageUpload.BLOG, channel.ulid),
        is_promotion=input.is_promotion,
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

    repo = injector.get(BlogInterface)
    create_ret = atomic_result(lambda: create_blog_data(new_data, price))
    if create_ret.is_err:
        return Result.err(create_ret.err_value)

    new_id = create_ret.ok_value
    objs_ret = repo.bulk_get([new_id])
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    if input.is_published:
        notification_ret = create_notification_data(channel.owner.id, 0, NotificationTypeNo.BLOG, obj.id, NotificationObjectType.BLOG)
        if notification_ret.is_err:
            log.error("create failed", error=notification_ret.err_value.message, object_type=NotificationObjectType.BLOG.value, object_id=obj.id)

    return Result.ok(MediaCreateDTO(ulid=obj.ulid))


@Result.shield_exception()
def create_comic(user_id: int, input: ComicCreateDTO, image: UploadedFile, pages: list[UploadedFile]) -> Result[MediaCreateDTO, WriteError]:
    published_at_ret = validate_published_at(input.published_at, timezone.localtime())
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    upload_ret = validate_uploads([(image, ImageUpload.COMIC), *[(p, ImageUpload.COMIC_PAGE) for p in pages]])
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

    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    new_data = ComicData(
        id=0,
        ulid="",
        title=input.title,
        content=input.content,
        image=save_upload(image, ImageUpload.COMIC, channel.ulid),
        pages=[save_upload(p, ImageUpload.COMIC_PAGE, channel.ulid) for p in pages],
        free_pages=0,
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

    repo = injector.get(ComicInterface)
    create_ret = atomic_result(lambda: create_comic_data(new_data))
    if create_ret.is_err:
        return Result.err(create_ret.err_value)

    new_id = create_ret.ok_value
    objs_ret = repo.bulk_get([new_id])
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    if input.is_published:
        notification_ret = create_notification_data(channel.owner.id, 0, NotificationTypeNo.COMIC, obj.id, NotificationObjectType.COMIC)
        if notification_ret.is_err:
            log.error("create failed", error=notification_ret.err_value.message, object_type=NotificationObjectType.COMIC.value, object_id=obj.id)

    return Result.ok(MediaCreateDTO(ulid=obj.ulid))


@Result.shield_exception()
def create_picture(user_id: int, input: PictureCreateDTO, images: list[UploadedFile]) -> Result[MediaCreateDTO, WriteError]:
    published_at_ret = validate_published_at(input.published_at, timezone.localtime())
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    upload_ret = validate_uploads([(i, ImageUpload.PICTURE) for i in images])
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

    picture_images = [convert_picture_upload(save_picture_upload(i, channel.ulid)) for i in images]
    thumbnail = save_picture_thumbnail(picture_images[0].image, channel.ulid) if len(picture_images) > 0 else ""
    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    new_data = PictureData(
        id=0,
        ulid="",
        title=input.title,
        content=input.content,
        image=thumbnail,
        is_commercial=False,
        view_count=0,
        like_count=0,
        is_limited=input.is_limited,
        is_published=input.is_published,
        published_at=input.published_at,
        created_at=datetime.min,
        updated_at=datetime.min,
        channel=channel,
        category=category_data,
        images=picture_images,
        hashtags=[],
    )

    repo = injector.get(PictureInterface)
    create_ret = atomic_result(lambda: create_picture_data(new_data))
    if create_ret.is_err:
        return Result.err(create_ret.err_value)

    new_id = create_ret.ok_value
    objs_ret = repo.bulk_get([new_id])
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    if input.is_published:
        notification_ret = create_notification_data(channel.owner.id, 0, NotificationTypeNo.PICTURE, obj.id, NotificationObjectType.PICTURE)
        if notification_ret.is_err:
            log.error("create failed", error=notification_ret.err_value.message, object_type=NotificationObjectType.PICTURE.value, object_id=obj.id)

    return Result.ok(MediaCreateDTO(ulid=obj.ulid))


@Result.shield_exception()
def create_chat(user_id: int, input: ChatCreateDTO) -> Result[MediaCreateDTO, WriteError]:
    published_at_ret = validate_published_at(input.published_at, timezone.localtime())
    if published_at_ret.is_err:
        return Result.err(published_at_ret.err_value)

    channel_ret = get_channel_data(input.channel_ulid)
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    channel = channel_ret.ok_value
    if channel is None:
        return Result.err(NotFoundError("error.channelNotFound"))

    if channel.owner.id != user_id:
        log.warning("owner mismatch", channel_ulid=channel.ulid, user_id=user_id)
        return Result.err(ForbiddenError("error.createFailed"))

    if input.ends_on is not None and timezone.localdate(input.published_at) > input.ends_on:
        return Result.err(ValidationError("error.publishedAtAfterPeriod"))

    category_data_ret = get_category_data(input.category_ulid)
    if category_data_ret.is_err:
        return Result.err(category_data_ret.err_value)

    category_data = category_data_ret.ok_value

    new_data = ChatData(
        id=0,
        ulid="",
        title=input.title,
        content=input.content,
        view_count=0,
        like_count=0,
        ends_on=input.ends_on,
        sale_ends_on=None,
        thread_count=0,
        joined_count=0,
        is_limited=input.is_limited,
        is_published=input.is_published,
        published_at=input.published_at,
        created_at=datetime.min,
        updated_at=datetime.min,
        channel=channel,
        category=category_data,
        hashtags=[],
    )

    repo = injector.get(ChatInterface)
    create_ret = atomic_result(lambda: create_chat_data(new_data))
    if create_ret.is_err:
        return Result.err(create_ret.err_value)

    new_id = create_ret.ok_value
    objs_ret = repo.bulk_get([new_id])
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    obj = objs[0]
    if input.is_published:
        notification_ret = create_notification_data(channel.owner.id, 0, NotificationTypeNo.CHAT, obj.id, NotificationObjectType.CHAT)
        if notification_ret.is_err:
            log.error("create failed", error=notification_ret.err_value.message, object_type=NotificationObjectType.CHAT.value, object_id=obj.id)

    return Result.ok(MediaCreateDTO(ulid=obj.ulid))


@Result.shield_exception()
def get_home(limit: int, search: str, sort: MediaSort) -> Result[HomeDTO, FatalError]:
    videos_ret = get_videos(search, sort=sort, limit=limit)
    if videos_ret.is_err:
        return Result.err(videos_ret.err_value)

    audios_ret = get_audios(search, sort=sort, limit=limit)
    if audios_ret.is_err:
        return Result.err(audios_ret.err_value)

    blogs_ret = get_blogs(search, sort=sort, limit=limit)
    if blogs_ret.is_err:
        return Result.err(blogs_ret.err_value)

    comics_ret = get_comics(search, sort=sort, limit=limit)
    if comics_ret.is_err:
        return Result.err(comics_ret.err_value)

    pictures_ret = get_pictures(search, sort=sort, limit=limit)
    if pictures_ret.is_err:
        return Result.err(pictures_ret.err_value)

    chats_ret = get_chats(search, sort=sort, limit=limit)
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
def get_videos(search: str, id: int = 0, channel_id: int = 0, owner_id: int = 0, user_id: int | None = None, sort: MediaSort = MediaSort.RECOMMEND, media_ids: list[int] | None = None, limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[VideoData], int], FatalError]:
    repo = injector.get(VideoInterface)
    if media_ids is not None and len(media_ids) == 0:
        return Result.ok(([], 0))

    filter = FilterOption(exclude_id=id, ids=media_ids or [], search=search, is_published=True, owner_id=owner_id, channel_id=channel_id, is_recommend=sort == MediaSort.TRENDING)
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
        image=create_url(o.image),
        video=create_url(o.video),
        convert=create_url(o.convert),
    ) for o in objs]

    return Result.ok((data, total))


@Result.shield_exception()
def get_audios(search: str, id: int = 0, channel_id: int = 0, owner_id: int = 0, user_id: int | None = None, sort: MediaSort = MediaSort.RECOMMEND, media_ids: list[int] | None = None, limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[AudioData], int], FatalError]:
    repo = injector.get(AudioInterface)
    if media_ids is not None and len(media_ids) == 0:
        return Result.ok(([], 0))

    filter = FilterOption(exclude_id=id, ids=media_ids or [], search=search, is_published=True, owner_id=owner_id, channel_id=channel_id, is_recommend=sort == MediaSort.TRENDING)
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
    data = [replace(o, image=create_url(o.image), audio=create_url(o.audio)) for o in objs]
    return Result.ok((data, total))


@Result.shield_exception()
def get_blogs(search: str, id: int = 0, channel_id: int = 0, owner_id: int = 0, user_id: int | None = None, sort: MediaSort = MediaSort.RECOMMEND, media_ids: list[int] | None = None, limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[BlogData], int], FatalError]:
    repo = injector.get(BlogInterface)
    if media_ids is not None and len(media_ids) == 0:
        return Result.ok(([], 0))

    filter = FilterOption(exclude_id=id, ids=media_ids or [], search=search, is_published=True, owner_id=owner_id, channel_id=channel_id, is_recommend=sort == MediaSort.TRENDING)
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
    data = [replace(o, image=create_url(o.image)) for o in objs]
    return Result.ok((data, total))


@Result.shield_exception()
def get_comics(search: str, id: int = 0, channel_id: int = 0, owner_id: int = 0, user_id: int | None = None, sort: MediaSort = MediaSort.RECOMMEND, media_ids: list[int] | None = None, limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[ComicData], int], FatalError]:
    repo = injector.get(ComicInterface)
    if media_ids is not None and len(media_ids) == 0:
        return Result.ok(([], 0))

    filter = FilterOption(exclude_id=id, ids=media_ids or [], search=search, is_published=True, owner_id=owner_id, channel_id=channel_id, is_recommend=sort == MediaSort.TRENDING)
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

    data = [replace(o, image=create_url(o.image), pages=[]) for o in objs]
    return Result.ok((data, total))


@Result.shield_exception()
def get_pictures(search: str, id: int = 0, channel_id: int = 0, owner_id: int = 0, user_id: int | None = None, sort: MediaSort = MediaSort.RECOMMEND, media_ids: list[int] | None = None, limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[PictureData], int], FatalError]:
    repo = injector.get(PictureInterface)
    if media_ids is not None and len(media_ids) == 0:
        return Result.ok(([], 0))

    filter = FilterOption(exclude_id=id, ids=media_ids or [], search=search, is_published=True, owner_id=owner_id, channel_id=channel_id, is_recommend=sort == MediaSort.TRENDING)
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
    data = [replace(o, image=create_url(o.image), images=[]) for o in objs]
    return Result.ok((data, total))


@Result.shield_exception()
def get_chats(search: str, id: int = 0, channel_id: int = 0, owner_id: int = 0, user_id: int | None = None, sort: MediaSort = MediaSort.RECOMMEND, media_ids: list[int] | None = None, limit: int = MEDIA_PAGE_SIZE, offset: int = 0) -> Result[tuple[list[ChatData], int], FatalError]:
    repo = injector.get(ChatInterface)
    if media_ids is not None and len(media_ids) == 0:
        return Result.ok(([], 0))

    filter = FilterOption(exclude_id=id, ids=media_ids or [], search=search, is_published=True, owner_id=owner_id, channel_id=channel_id, is_recommend=sort == MediaSort.TRENDING)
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
    return Result.ok((objs, total))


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
        like_ret = repo.is_liked(obj.id, user_id)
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
        image=create_url(obj.image),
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
def get_audio_detail(user_id: int | None, ulid: str, is_published: bool = True) -> Result[AudioDetailDTO, FindError]:
    repo = injector.get(AudioInterface)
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

    type_no = comment_type_no_map(CommentType.AUDIO)
    comments_ret = get_comments_data(type_no=type_no, object_id=obj.id, user_id=user_id)
    if comments_ret.is_err:
        return Result.err(comments_ret.err_value)

    comments = comments_ret.ok_value
    is_like = False
    if user_id is not None:
        like_ret = repo.is_liked(obj.id, user_id)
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
    series_ret = get_media_series_data(MediaType.AUDIO, obj.id)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    series = series_ret.ok_value
    product_ret = get_product_data(ProductType.HIRES, obj.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    is_purchased = False
    if user_id is not None and product is not None and user_id != obj.channel.owner.id:
        purchase_ids_ret = get_purchase_ids_data([product.id], user_id)
        if purchase_ids_ret.is_err:
            return Result.err(purchase_ids_ret.err_value)

        purchase_ids = purchase_ids_ret.ok_value
        is_purchased = len(purchase_ids) > 0

    data = AudioDetailDTO(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        lyric=obj.lyric if is_shown else "",
        image=create_url(obj.image),
        audio=create_url(obj.audio) if is_shown else "",
        gain=obj.gain,
        view_count=obj.view_count,
        like_count=obj.like_count,
        is_purchased=is_purchased,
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
        hires=obj.hires,
        product=product,
    )

    return Result.ok(data)


@Result.shield_exception()
def get_hires_url(user_id: int, ulid: str) -> Result[str, AccessError]:
    repo = injector.get(AudioInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid), SortOption(), PageOption(limit=1))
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
    hires = obj.hires
    if hires is None:
        log.info("hires not found", ulid=ulid)
        return Result.err(NotFoundError("error.hiresNotFound"))

    if user_id != obj.channel.owner.id:
        purchase_ids_ret = get_product_purchase_ids_data(ProductType.HIRES, [obj.id], user_id)
        if purchase_ids_ret.is_err:
            return Result.err(purchase_ids_ret.err_value)

        purchase_ids = purchase_ids_ret.ok_value
        if len(purchase_ids) == 0:
            log.warning("not purchased", ulid=ulid, user_id=user_id)
            return Result.err(ForbiddenError("error.hiresNotPurchased"))

    return Result.ok(create_download_url(private_storage(), hires.file))


@Result.shield_exception()
def get_picture_url(user_id: int, ulid: str) -> Result[list[str], AccessError]:
    repo = injector.get(PictureInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid), SortOption(), PageOption(limit=1))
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
    if user_id != obj.channel.owner.id:
        product_ret = get_product_data(ProductType.PICTURE, obj.id)
        if product_ret.is_err:
            return Result.err(product_ret.err_value)

        product = product_ret.ok_value
        if product is None:
            log.info("not for sale", ulid=ulid)
            return Result.err(NotFoundError("error.pictureNotForSale"))

        purchase_ids_ret = get_purchase_ids_data([product.id], user_id)
        if purchase_ids_ret.is_err:
            return Result.err(purchase_ids_ret.err_value)

        purchase_ids = purchase_ids_ret.ok_value
        if len(purchase_ids) == 0:
            log.warning("not purchased", ulid=ulid, user_id=user_id)
            return Result.err(ForbiddenError("error.pictureNotPurchased"))

    storage = picture_storage()
    return Result.ok([create_download_url(storage, i.image) for i in obj.images])


@Result.shield_exception()
def get_blog_detail(user_id: int | None, ulid: str, is_published: bool = True) -> Result[BlogDetailDTO, FindError]:
    repo = injector.get(BlogInterface)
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

    type_no = comment_type_no_map(CommentType.BLOG)
    comments_ret = get_comments_data(type_no=type_no, object_id=obj.id, user_id=user_id)
    if comments_ret.is_err:
        return Result.err(comments_ret.err_value)

    comments = comments_ret.ok_value
    is_like = False
    if user_id is not None:
        like_ret = repo.is_liked(obj.id, user_id)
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
    series_ret = get_media_series_data(MediaType.BLOG, obj.id)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    series = series_ret.ok_value
    product_ret = get_product_data(ProductType.BLOG, obj.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    is_owner = user_id == obj.channel.owner.id
    is_purchased = False
    if user_id is not None and product is not None and not is_owner:
        purchase_ids_ret = get_purchase_ids_data([product.id], user_id)
        if purchase_ids_ret.is_err:
            return Result.err(purchase_ids_ret.err_value)

        purchase_ids = purchase_ids_ret.ok_value
        is_purchased = len(purchase_ids) > 0

    data =BlogDetailDTO(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        richtext=obj.richtext if is_shown else "",
        paid_text=obj.paid_text if is_shown and (is_owner or is_purchased) else "",
        image=create_url(obj.image),
        is_promotion=obj.is_promotion,
        is_purchased=is_purchased,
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
        product=product,
    )

    return Result.ok(data)


@Result.shield_exception()
def get_comic_detail(user_id: int | None, ulid: str, is_published: bool = True) -> Result[ComicDetailDTO, FindError]:
    repo = injector.get(ComicInterface)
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

    type_no = comment_type_no_map(CommentType.COMIC)
    comments_ret = get_comments_data(type_no=type_no, object_id=obj.id, user_id=user_id)
    if comments_ret.is_err:
        return Result.err(comments_ret.err_value)

    comments = comments_ret.ok_value
    is_like = False
    if user_id is not None:
        like_ret = repo.is_liked(obj.id, user_id)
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
    series_ret = get_media_series_data(MediaType.COMIC, obj.id)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    series = series_ret.ok_value
    product_ret = get_product_data(ProductType.COMIC, obj.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    is_owner = user_id == obj.channel.owner.id
    is_purchased = False
    if user_id is not None and product is not None and not is_owner:
        purchase_ids_ret = get_purchase_ids_data([product.id], user_id)
        if purchase_ids_ret.is_err:
            return Result.err(purchase_ids_ret.err_value)

        purchase_ids = purchase_ids_ret.ok_value
        is_purchased = len(purchase_ids) > 0

    pages = obj.pages if product is None or is_owner or is_purchased else obj.pages[:obj.free_pages]
    data =ComicDetailDTO(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        image=create_url(obj.image),
        page_count=len(obj.pages),
        pages=[create_comic_page_url(p) for p in pages] if is_shown else [],
        view_count=obj.view_count,
        like_count=obj.like_count,
        is_purchased=is_purchased,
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
        product=product,
    )

    return Result.ok(data)


@Result.shield_exception()
def get_picture_detail(user_id: int | None, ulid: str, is_published: bool = True) -> Result[PictureDetailDTO, FindError]:
    repo = injector.get(PictureInterface)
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

    type_no = comment_type_no_map(CommentType.PICTURE)
    comments_ret = get_comments_data(type_no=type_no, object_id=obj.id, user_id=user_id)
    if comments_ret.is_err:
        return Result.err(comments_ret.err_value)

    comments = comments_ret.ok_value
    is_like = False
    if user_id is not None:
        like_ret = repo.is_liked(obj.id, user_id)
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
    series_ret = get_media_series_data(MediaType.PICTURE, obj.id)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    series = series_ret.ok_value
    product_ret = get_product_data(ProductType.PICTURE, obj.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    is_owner = user_id == obj.channel.owner.id
    is_purchased = False
    if user_id is not None and product is not None and not is_owner:
        purchase_ids_ret = get_purchase_ids_data([product.id], user_id)
        if purchase_ids_ret.is_err:
            return Result.err(purchase_ids_ret.err_value)

        purchase_ids = purchase_ids_ret.ok_value
        is_purchased = len(purchase_ids) > 0

    data =PictureDetailDTO(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        image=create_url(obj.image),
        is_commercial=obj.is_commercial,
        view_count=obj.view_count,
        like_count=obj.like_count,
        is_purchased=is_purchased,
        is_limited=obj.is_limited,
        is_published=obj.is_published,
        published_at=obj.published_at,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        channel=obj.channel,
        hashtags=obj.hashtags,
        mediaUser=media_user,
        series=series,
        images=obj.images if is_shown else [],
        comments=comments,
        product=product,
    )

    return Result.ok(data)


@Result.shield_exception()
def get_chat_detail(user_id: int | None, ulid: str, is_published: bool = True) -> Result[ChatDetailDTO, FindError]:
    repo = injector.get(ChatInterface)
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
    product_ret = get_product_data(ProductType.CHAT, obj.id)
    if product_ret.is_err:
        return Result.err(product_ret.err_value)

    product = product_ret.ok_value
    is_owner = user_id == obj.channel.owner.id
    purchase = None
    if user_id is not None and product is not None and not is_owner:
        purchase_ret = get_active_purchase_data(product.id, user_id)
        if purchase_ret.is_err:
            return Result.err(purchase_ret.err_value)

        purchase = purchase_ret.ok_value

    is_purchased = purchase is not None

    is_like = False
    if user_id is not None:
        like_ret = repo.is_liked(obj.id, user_id)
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
    messages = []
    if is_shown and (product is None or is_owner or is_purchased):
        messages_ret = get_messages_data(obj.id, user_id)
        if messages_ret.is_err:
            return Result.err(messages_ret.err_value)

        messages = messages_ret.ok_value

    series_ret = get_media_series_data(MediaType.CHAT, obj.id)
    if series_ret.is_err:
        return Result.err(series_ret.err_value)

    series = series_ret.ok_value
    data =ChatDetailDTO(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        thread_count=obj.thread_count,
        joined_count=obj.joined_count,
        ends_on=obj.ends_on,
        sale_ends_on=obj.sale_ends_on,
        expires_at=purchase.expires_at if purchase is not None else None,
        view_count=obj.view_count,
        like_count=obj.like_count,
        is_purchased=is_purchased,
        is_limited=obj.is_limited,
        is_published=obj.is_published,
        published_at=obj.published_at,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        channel=obj.channel,
        hashtags=obj.hashtags,
        mediaUser=media_user,
        series=series,
        messages=messages,
        product=product,
    )

    return Result.ok(data)


@Result.shield_exception()
def is_joinable_chat(user_id: int | None, ulid: str) -> Result[bool, FatalError]:
    repo = injector.get(ChatInterface)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, is_published=True), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.ok(False)

    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    joinable_ret = get_chat_joinable_data(objs[0], user_id)
    if joinable_ret.is_err:
        return Result.err(joinable_ret.err_value)

    is_joinable = joinable_ret.ok_value
    return Result.ok(is_joinable)


@Result.shield_exception()
def increment_media_view(user_id: int | None, media_type: MediaType, ulid: str, source: AnalyticsSource, ip_address: str) -> Result[int, FindError]:
    region = None
    if user_id is not None:
        user_ret = get_user_data(user_id=user_id)
        if user_ret.is_err:
            return Result.err(user_ret.err_value)

        user = user_ret.ok_value
        if user is not None:
            region = prefecture_region(user.profile.country, user.profile.prefecture)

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
    view_ret = atomic_result(lambda: save_view_count_data(media_type, obj.id, obj.view_count, obj.channel.owner.id, ip_address, obj.category.ulid, region, source))
    if view_ret.is_err:
        return Result.err(view_ret.err_value)

    view_count = view_ret.ok_value
    return Result.ok(view_count)


@Result.shield_exception()
def increment_media_watch(media_type: MediaType, ulid: str, seconds: int, positions: list[int]) -> Result[None, FindError]:
    repo = get_media_repository(media_type)
    ids_ret = repo.get_ids(FilterOption(ulid=ulid, is_published=True), SortOption(), PageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    if len(objs) == 0:
        log.info("not found", ulid=ulid)
        return Result.err(NotFoundError("error.mediaNotFound"))

    obj = objs[0]
    save_ret = atomic_result(lambda: save_watch_data(obj.channel.owner.id, AnalyticsObjectType(media_type.value), obj.id, seconds, positions))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)
