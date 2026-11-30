from typing import assert_never
from ninja import File, Form, Router, UploadedFile
from django.http import HttpRequest
from myus.domain.category.data import CategoryData
from myus.domain.channel.data import ChannelData
from myus.domain.hashtag.data import HashtagData
from myus.domain.media.audio.data import AudioData, HiresData
from myus.domain.media.blog.data import BlogData
from myus.domain.media.chat.data import ChatData
from myus.domain.media.comic.data import ComicData
from myus.domain.media.common import MEDIA_PAGE_SIZE
from myus.domain.media.picture.data import PictureData, PictureImageData
from myus.domain.media.video.data import VideoData
from myus.domain.payment.product.data import ProductData
from myus.usecase.comment.dto import CommentDTO, ReplyDTO
from myus.usecase.media.core import create_video, create_audio, create_blog, create_comic, create_picture, create_chat
from myus.usecase.media.core import get_home, get_videos, get_audios, get_blogs, get_comics, get_pictures, get_chats
from myus.usecase.media.core import get_video_detail, get_audio_detail, get_hires_url, get_blog_detail, get_comic_detail, get_picture_detail, get_picture_url, get_chat_detail
from myus.usecase.media.core import increment_media_read, increment_media_watch
from myus.usecase.media.core import start_video_upload, get_video_upload_part_urls, complete_video_upload
from myus.usecase.media.dto import VideoCreateDTO, AudioCreateDTO, BlogCreateDTO, ComicCreateDTO, PictureCreateDTO, ChatCreateDTO, VideoUploadCreateDTO, VideoUploadPartDTO, VideoUploadCompleteDTO
from myus.usecase.message.dto import MessageDTO, MessagePollDTO
from myus.usecase.user.dto import AuthorDTO, MediaUserDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.constants.upload import UploadPartData
from myus.utils.enum.media import MediaSort
from myus.utils.functions.common import create_url, get_client_ip
from myus.utils.functions.file import create_comic_page_url, create_picture_image_url
from .auth.auth import auth_check
from .common.schema import ErrorOut, ErrorType, Limit, Offset
from .schema.category import CategoryOut
from .schema.channel import ChannelOut, ChannelOwnerOut
from .schema.comment import CommentOut, ReplyOut
from .schema.hashtag import HashtagOut
from .schema.media.input import VideoCreateIn, AudioCreateIn, BlogCreateIn, ComicCreateIn, PictureCreateIn, ChatCreateIn, MediaReadIn, MediaWatchIn, VideoUploadCreateIn, VideoUploadPartIn, VideoUploadCompleteIn
from .schema.media.output import HomeOut, VideoOut, AudioOut, BlogOut, ComicOut, PictureOut, ChatOut, MediaCreateOut, VideoUploadOut, VideoUploadPartOut, MediaReadOut, HiresOut, HiresUrlOut, ComicPageOut, PictureImageOut, PictureUrlOut
from .schema.media.output import VideoListOut, AudioListOut, BlogListOut, ComicListOut, PictureListOut, ChatListOut
from .schema.media.output import VideoDetailOut, AudioDetailOut, BlogDetailOut, ComicDetailOut, PictureDetailOut, ChatDetailOut
from .schema.media.output import VideoDetailsOut, AudioDetailsOut, BlogDetailsOut, ComicDetailsOut, PictureDetailsOut, ChatDetailsOut
from .schema.media.output import VideoSeriesOut, AudioSeriesOut, BlogSeriesOut, ComicSeriesOut, PictureSeriesOut, ChatSeriesOut
from .schema.message import MessageOut, MessagePollOptionOut, MessagePollOut, MessageReactionOut
from .schema.payment import MoneyOut, ProductOut
from .schema.user import AuthorOut, MediaUserOut


class HomeAPI:
    """HomeAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: HomeOut, 500: ErrorOut})
    def get(request: HttpRequest, search: str = "", sort: MediaSort = MediaSort.RECOMMEND):
        log.info("request", search=search, sort=sort)

        ret = get_home(8, search, sort)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        home = ret.ok_value
        data = HomeOut(
            videos=convert_videos(home.videos),
            audios=convert_audios(home.audios),
            blogs=convert_blogs(home.blogs),
            comics=convert_comics(home.comics),
            pictures=convert_pictures(home.pictures),
            chats=convert_chats(home.chats),
        )

        return 200, data


class VideoAPI:
    """VideoAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: MediaCreateOut, 400: ErrorOut, 500: ErrorOut})
    def create(
        request: HttpRequest,
        input: VideoCreateIn = Form(...),
        image: UploadedFile = File(...),
    ):
        log.info("request", input=input, image=image)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = VideoCreateDTO(**input.model_dump())
        obj_ret = create_video(user_id=user_id, input=dto, image=image)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj = obj_ret.ok_value
        data = MediaCreateOut(ulid=obj.ulid)
        return 200, data

    @staticmethod
    @router.post("/upload", response={200: VideoUploadOut, 400: ErrorOut, 500: ErrorOut})
    def upload(request: HttpRequest, input: VideoUploadCreateIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = VideoUploadCreateDTO(**input.model_dump())
        ret = start_video_upload(user_id, dto)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        upload = ret.ok_value
        return 200, VideoUploadOut(token=upload.token, part_size=upload.part_size, part_count=upload.part_count)

    @staticmethod
    @router.post("/upload/part", response={200: VideoUploadPartOut, 400: ErrorOut, 500: ErrorOut})
    def upload_part(request: HttpRequest, input: VideoUploadPartIn):
        log.info("request", part_numbers=input.part_numbers)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = VideoUploadPartDTO(token=input.token, part_numbers=input.part_numbers)
        ret = get_video_upload_part_urls(user_id, dto)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        urls = ret.ok_value
        return 200, VideoUploadPartOut(urls=urls)

    @staticmethod
    @router.post("/upload/complete", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def upload_complete(request: HttpRequest, input: VideoUploadCompleteIn):
        log.info("request", part_count=len(input.parts))

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        parts = [UploadPartData(part_number=p.part_number, etag=p.etag) for p in input.parts]
        dto = VideoUploadCompleteDTO(token=input.token, parts=parts)
        ret = complete_video_upload(user_id, dto)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        return 200, None

    @staticmethod
    @router.get("", response={200: VideoListOut, 500: ErrorOut})
    def list(request: HttpRequest, search: str = "", sort: MediaSort = MediaSort.LATEST, limit: Limit = MEDIA_PAGE_SIZE, offset: Offset = 0):
        log.info("request", search=search, sort=sort, limit=limit, offset=offset)
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        videos_ret = get_videos(search, user_id=user_id, sort=sort, limit=limit, offset=offset)
        if videos_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = videos_ret.ok_value
        data = VideoListOut(items=convert_videos(objs), total=total)
        return 200, data

    @staticmethod
    @router.get("/{ulid}", response={200: VideoDetailsOut, 400: ErrorOut, 500: ErrorOut})
    def detail(request: HttpRequest, ulid: str, search: str = ""):
        log.info("request", ulid=ulid, search=search)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        detail_ret = get_video_detail(user_id=user_id, ulid=ulid, is_published=True)
        if detail_ret.is_err:
            message = detail_ret.err_value.message
            match detail_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(detail_ret.err_value)

        obj = detail_ret.ok_value

        list_ret = get_videos(search, obj.id)
        if list_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, _ = list_ret.ok_value
        series_ret = get_videos("", media_ids=obj.series.media_ids, limit=0)
        if series_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        series_objs, _ = series_ret.ok_value

        data = VideoDetailsOut(
            detail=VideoDetailOut(
                ulid=obj.ulid,
                title=obj.title,
                content=obj.content,
                image=obj.image,
                video=obj.video,
                convert=obj.convert,
                is_ad_shown=obj.is_ad_shown,
                comments=convert_comments(obj.comments),
                hashtags=convert_hashtags(obj.hashtags),
                view_count=obj.view_count,
                like_count=obj.like_count,
                is_limited=obj.is_limited,
                is_published=obj.is_published,
                published_at=obj.published_at,
                created_at=obj.created_at,
                updated_at=obj.updated_at,
                channel=convert_channel(obj.channel),
                mediaUser=convert_media_user(obj.mediaUser),
            ),
            list=convert_videos(objs),
            series=VideoSeriesOut(ulid=obj.series.ulid, title=obj.series.title, items=convert_videos(series_objs)),
        )

        return 200, data


class AudioAPI:
    """AudioAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: MediaCreateOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: AudioCreateIn = Form(...), audio: UploadedFile = File(...), image: UploadedFile | None = File(None)):
        log.info("request", input=input, audio=audio)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = AudioCreateDTO(**input.model_dump())
        obj_ret = create_audio(user_id=user_id, input=dto, audio=audio, image=image)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj = obj_ret.ok_value
        data = MediaCreateOut(ulid=obj.ulid)
        return 200, data

    @staticmethod
    @router.get("", response={200: AudioListOut, 500: ErrorOut})
    def list(request: HttpRequest, search: str = "", sort: MediaSort = MediaSort.LATEST, limit: Limit = MEDIA_PAGE_SIZE, offset: Offset = 0):
        log.info("request", search=search, sort=sort, limit=limit, offset=offset)
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        audios_ret = get_audios(search, user_id=user_id, sort=sort, limit=limit, offset=offset)
        if audios_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = audios_ret.ok_value
        data = AudioListOut(items=convert_audios(objs), total=total)
        return 200, data

    @staticmethod
    @router.get("/{ulid}", response={200: AudioDetailsOut, 400: ErrorOut, 500: ErrorOut})
    def detail(request: HttpRequest, ulid: str, search: str = ""):
        log.info("request", ulid=ulid, search=search)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        detail_ret = get_audio_detail(user_id=user_id, ulid=ulid, is_published=True)
        if detail_ret.is_err:
            message = detail_ret.err_value.message
            match detail_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(detail_ret.err_value)

        obj = detail_ret.ok_value

        list_ret = get_audios(search, obj.id)
        if list_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, _ = list_ret.ok_value
        series_ret = get_audios("", media_ids=obj.series.media_ids, limit=0)
        if series_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        series_objs, _ = series_ret.ok_value

        data = AudioDetailsOut(
            detail=AudioDetailOut(
                ulid=obj.ulid,
                title=obj.title,
                content=obj.content,
                lyric=obj.lyric,
                image=obj.image,
                audio=obj.audio,
                gain=obj.gain,
                is_purchased=obj.is_purchased,
                comments=convert_comments(obj.comments),
                hires=convert_hires(obj.hires),
                product=convert_product(obj.product),
                hashtags=convert_hashtags(obj.hashtags),
                view_count=obj.view_count,
                like_count=obj.like_count,
                is_limited=obj.is_limited,
                is_published=obj.is_published,
                published_at=obj.published_at,
                created_at=obj.created_at,
                updated_at=obj.updated_at,
                channel=convert_channel(obj.channel),
                mediaUser=convert_media_user(obj.mediaUser),
            ),
            list=convert_audios(objs),
            series=AudioSeriesOut(ulid=obj.series.ulid, title=obj.series.title, items=convert_audios(series_objs)),
        )

        return 200, data

    @staticmethod
    @router.get("/{ulid}/hires", response={200: HiresUrlOut, 400: ErrorOut, 500: ErrorOut})
    def hires(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        url_ret = get_hires_url(user_id, ulid)
        if url_ret.is_err:
            message = url_ret.err_value.message
            match url_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(url_ret.err_value)

        url = url_ret.ok_value
        return 200, HiresUrlOut(url=url)


class BlogAPI:
    """BlogAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: MediaCreateOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: BlogCreateIn = Form(...), image: UploadedFile = File(...)):
        log.info("request", input=input, image=image)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = BlogCreateDTO(**input.model_dump())
        obj_ret = create_blog(user_id=user_id, input=dto, image=image)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj = obj_ret.ok_value
        data = MediaCreateOut(ulid=obj.ulid)
        return 200, data

    @staticmethod
    @router.get("", response={200: BlogListOut, 500: ErrorOut})
    def list(request: HttpRequest, search: str = "", sort: MediaSort = MediaSort.LATEST, limit: Limit = MEDIA_PAGE_SIZE, offset: Offset = 0):
        log.info("request", search=search, sort=sort, limit=limit, offset=offset)
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        blogs_ret = get_blogs(search, user_id=user_id, sort=sort, limit=limit, offset=offset)
        if blogs_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = blogs_ret.ok_value
        data = BlogListOut(items=convert_blogs(objs), total=total)
        return 200, data

    @staticmethod
    @router.get("/{ulid}", response={200: BlogDetailsOut, 400: ErrorOut, 500: ErrorOut})
    def detail(request: HttpRequest, ulid: str, search: str = ""):
        log.info("request", ulid=ulid, search=search)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        detail_ret = get_blog_detail(user_id=user_id, ulid=ulid, is_published=True)
        if detail_ret.is_err:
            message = detail_ret.err_value.message
            match detail_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(detail_ret.err_value)

        obj = detail_ret.ok_value

        list_ret = get_blogs(search, obj.id)
        if list_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, _ = list_ret.ok_value
        series_ret = get_blogs("", media_ids=obj.series.media_ids, limit=0)
        if series_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        series_objs, _ = series_ret.ok_value

        data = BlogDetailsOut(
            detail=BlogDetailOut(
                ulid=obj.ulid,
                title=obj.title,
                content=obj.content,
                richtext=obj.richtext,
                paid_text=obj.paid_text,
                image=obj.image,
                is_promotion=obj.is_promotion,
                is_purchased=obj.is_purchased,
                comments=convert_comments(obj.comments),
                product=convert_product(obj.product),
                hashtags=convert_hashtags(obj.hashtags),
                view_count=obj.view_count,
                like_count=obj.like_count,
                is_limited=obj.is_limited,
                is_published=obj.is_published,
                published_at=obj.published_at,
                created_at=obj.created_at,
                updated_at=obj.updated_at,
                channel=convert_channel(obj.channel),
                mediaUser=convert_media_user(obj.mediaUser),
            ),
            list=convert_blogs(objs),
            series=BlogSeriesOut(ulid=obj.series.ulid, title=obj.series.title, items=convert_blogs(series_objs)),
        )

        return 200, data


class ComicAPI:
    """ComicAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: MediaCreateOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: ComicCreateIn = Form(...), image: UploadedFile = File(...), pages: list[UploadedFile] = File(...)):
        log.info("request", input=input, image=image, pages=pages)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = ComicCreateDTO(**input.model_dump())
        obj_ret = create_comic(user_id=user_id, input=dto, image=image, pages=pages)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj = obj_ret.ok_value
        data = MediaCreateOut(ulid=obj.ulid)
        return 200, data

    @staticmethod
    @router.get("", response={200: ComicListOut, 500: ErrorOut})
    def list(request: HttpRequest, search: str = "", sort: MediaSort = MediaSort.LATEST, limit: Limit = MEDIA_PAGE_SIZE, offset: Offset = 0):
        log.info("request", search=search, sort=sort, limit=limit, offset=offset)
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        comics_ret = get_comics(search, user_id=user_id, sort=sort, limit=limit, offset=offset)
        if comics_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = comics_ret.ok_value
        data = ComicListOut(items=convert_comics(objs), total=total)
        return 200, data

    @staticmethod
    @router.get("/{ulid}", response={200: ComicDetailsOut, 400: ErrorOut, 500: ErrorOut})
    def detail(request: HttpRequest, ulid: str, search: str = ""):
        log.info("request", ulid=ulid, search=search)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        detail_ret = get_comic_detail(user_id=user_id, ulid=ulid, is_published=True)
        if detail_ret.is_err:
            message = detail_ret.err_value.message
            match detail_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(detail_ret.err_value)

        obj = detail_ret.ok_value

        list_ret = get_comics(search, obj.id)
        if list_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, _ = list_ret.ok_value
        series_ret = get_comics("", media_ids=obj.series.media_ids, limit=0)
        if series_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        series_objs, _ = series_ret.ok_value

        data = ComicDetailsOut(
            detail=ComicDetailOut(
                ulid=obj.ulid,
                title=obj.title,
                content=obj.content,
                image=obj.image,
                page_count=obj.page_count,
                is_purchased=obj.is_purchased,
                pages=obj.pages,
                comments=convert_comments(obj.comments),
                product=convert_product(obj.product),
                hashtags=convert_hashtags(obj.hashtags),
                view_count=obj.view_count,
                like_count=obj.like_count,
                is_limited=obj.is_limited,
                is_published=obj.is_published,
                published_at=obj.published_at,
                created_at=obj.created_at,
                updated_at=obj.updated_at,
                channel=convert_channel(obj.channel),
                mediaUser=convert_media_user(obj.mediaUser),
            ),
            list=convert_comics(objs),
            series=ComicSeriesOut(ulid=obj.series.ulid, title=obj.series.title, items=convert_comics(series_objs)),
        )

        return 200, data


class PictureAPI:
    """PictureAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: MediaCreateOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: PictureCreateIn = Form(...), images: list[UploadedFile] = File(...)):
        log.info("request", input=input, images=images)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = PictureCreateDTO(**input.model_dump())
        obj_ret = create_picture(user_id=user_id, input=dto, images=images)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj = obj_ret.ok_value
        data = MediaCreateOut(ulid=obj.ulid)
        return 200, data

    @staticmethod
    @router.get("", response={200: PictureListOut, 500: ErrorOut})
    def list(request: HttpRequest, search: str = "", sort: MediaSort = MediaSort.LATEST, limit: Limit = MEDIA_PAGE_SIZE, offset: Offset = 0):
        log.info("request", search=search, sort=sort, limit=limit, offset=offset)
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        pictures_ret = get_pictures(search, user_id=user_id, sort=sort, limit=limit, offset=offset)
        if pictures_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = pictures_ret.ok_value
        data = PictureListOut(items=convert_pictures(objs), total=total)
        return 200, data

    @staticmethod
    @router.get("/{ulid}", response={200: PictureDetailsOut, 400: ErrorOut, 500: ErrorOut})
    def detail(request: HttpRequest, ulid: str, search: str = ""):
        log.info("request", ulid=ulid, search=search)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        detail_ret = get_picture_detail(user_id=user_id, ulid=ulid, is_published=True)
        if detail_ret.is_err:
            message = detail_ret.err_value.message
            match detail_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(detail_ret.err_value)

        obj = detail_ret.ok_value

        list_ret = get_pictures(search, obj.id)
        if list_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, _ = list_ret.ok_value
        series_ret = get_pictures("", media_ids=obj.series.media_ids, limit=0)
        if series_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        series_objs, _ = series_ret.ok_value

        data = PictureDetailsOut(
            detail=PictureDetailOut(
                ulid=obj.ulid,
                title=obj.title,
                content=obj.content,
                image=obj.image,
                is_commercial=obj.is_commercial,
                is_purchased=obj.is_purchased,
                images=convert_picture_images(obj.images),
                comments=convert_comments(obj.comments),
                product=convert_product(obj.product),
                hashtags=convert_hashtags(obj.hashtags),
                view_count=obj.view_count,
                like_count=obj.like_count,
                is_limited=obj.is_limited,
                is_published=obj.is_published,
                published_at=obj.published_at,
                created_at=obj.created_at,
                updated_at=obj.updated_at,
                channel=convert_channel(obj.channel),
                mediaUser=convert_media_user(obj.mediaUser),
            ),
            list=convert_pictures(objs),
            series=PictureSeriesOut(ulid=obj.series.ulid, title=obj.series.title, items=convert_pictures(series_objs)),
        )

        return 200, data


    @staticmethod
    @router.get("/{ulid}/url", response={200: PictureUrlOut, 400: ErrorOut, 500: ErrorOut})
    def url(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        urls_ret = get_picture_url(user_id, ulid)
        if urls_ret.is_err:
            message = urls_ret.err_value.message
            match urls_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(urls_ret.err_value)

        urls = urls_ret.ok_value
        return 200, PictureUrlOut(urls=urls)

class ChatAPI:
    """ChatAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: MediaCreateOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: ChatCreateIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = ChatCreateDTO(**input.model_dump())
        obj_ret = create_chat(user_id=user_id, input=dto)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj = obj_ret.ok_value
        data = MediaCreateOut(ulid=obj.ulid)
        return 200, data

    @staticmethod
    @router.get("", response={200: ChatListOut, 500: ErrorOut})
    def list(request: HttpRequest, search: str = "", sort: MediaSort = MediaSort.LATEST, limit: Limit = MEDIA_PAGE_SIZE, offset: Offset = 0):
        log.info("request", search=search, sort=sort, limit=limit, offset=offset)
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        chats_ret = get_chats(search, user_id=user_id, sort=sort, limit=limit, offset=offset)
        if chats_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = chats_ret.ok_value
        data = ChatListOut(items=convert_chats(objs), total=total)
        return 200, data

    @staticmethod
    @router.get("/{ulid}", response={200: ChatDetailsOut, 400: ErrorOut, 500: ErrorOut})
    def detail(request: HttpRequest, ulid: str, search: str = ""):
        log.info("request", ulid=ulid, search=search)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        detail_ret = get_chat_detail(user_id=user_id, ulid=ulid, is_published=True)
        if detail_ret.is_err:
            message = detail_ret.err_value.message
            match detail_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(detail_ret.err_value)

        obj = detail_ret.ok_value

        list_ret = get_chats(search, obj.id)
        if list_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, _ = list_ret.ok_value
        series_ret = get_chats("", media_ids=obj.series.media_ids, limit=0)
        if series_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        series_objs, _ = series_ret.ok_value

        data = ChatDetailsOut(
            detail=ChatDetailOut(
                ulid=obj.ulid,
                title=obj.title,
                content=obj.content,
                thread_count=obj.thread_count,
                joined_count=obj.joined_count,
                is_purchased=obj.is_purchased,
                ends_on=obj.ends_on,
                sale_ends_on=obj.sale_ends_on,
                expires_at=obj.expires_at,
                messages=convert_messages(obj.messages),
                product=convert_product(obj.product),
                hashtags=convert_hashtags(obj.hashtags),
                view_count=obj.view_count,
                like_count=obj.like_count,
                is_limited=obj.is_limited,
                is_published=obj.is_published,
                published_at=obj.published_at,
                created_at=obj.created_at,
                updated_at=obj.updated_at,
                channel=convert_channel(obj.channel),
                mediaUser=convert_media_user(obj.mediaUser),
            ),
            list=convert_chats(objs),
            series=ChatSeriesOut(ulid=obj.series.ulid, title=obj.series.title, items=convert_chats(series_objs)),
        )

        return 200, data


class MediaReadAPI:
    """MediaReadAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: MediaReadOut, 400: ErrorOut, 500: ErrorOut})
    def post(request: HttpRequest, input: MediaReadIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        ret = increment_media_read(user_id, input.media_type, input.ulid, input.source, get_client_ip(request))
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        view_count = ret.ok_value
        return 200, MediaReadOut(view_count=view_count)


class MediaWatchAPI:
    """MediaWatchAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def post(request: HttpRequest, input: MediaWatchIn):
        log.info("request", input=input)

        ret = increment_media_watch(input.media_type, input.ulid, input.seconds, input.positions)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        return 200, None


def convert_videos(objs: list[VideoData], is_owner: bool = False) -> list[VideoOut]:
    data = [
        VideoOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            image=x.image,
            video=x.video if is_owner or not x.is_limited else "",
            convert=x.convert if is_owner or not x.is_limited else "",
            encode_status=x.encode_status,
            is_ad_shown=x.is_ad_shown,
            view_count=x.view_count,
            like_count=x.like_count,
            is_limited=x.is_limited,
            is_published=x.is_published,
            published_at=x.published_at,
            created_at=x.created_at,
            updated_at=x.updated_at,
            channel=convert_channel(x.channel),
            category=convert_category(x.category),
        ) for x in objs
    ]
    return data


def convert_audios(objs: list[AudioData], is_owner: bool = False) -> list[AudioOut]:
    data = [
        AudioOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            lyric=x.lyric if is_owner or not x.is_limited else "",
            image=x.image,
            audio=x.audio if is_owner or not x.is_limited else "",
            gain=x.gain,
            encode_status=x.encode_status,
            view_count=x.view_count,
            like_count=x.like_count,
            is_limited=x.is_limited,
            is_published=x.is_published,
            published_at=x.published_at,
            created_at=x.created_at,
            updated_at=x.updated_at,
            channel=convert_channel(x.channel),
            category=convert_category(x.category),
            hires=None,
            product=None,
        ) for x in objs
    ]
    return data


def convert_hires(hires: HiresData | None) -> HiresOut | None:
    if hires is None:
        return None

    return HiresOut(sample_rate=hires.sample_rate, bit_depth=hires.bit_depth)


def convert_product(product: ProductData | None) -> ProductOut | None:
    if product is None:
        return None

    return ProductOut(ulid=product.ulid, price=MoneyOut(amount=product.price.amount, currency=product.price.currency))


def convert_blogs(objs: list[BlogData], is_owner: bool = False) -> list[BlogOut]:
    data = [
        BlogOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            image=x.image,
            richtext=x.richtext if is_owner or not x.is_limited else "",
            paid_text="",
            is_promotion=x.is_promotion,
            view_count=x.view_count,
            like_count=x.like_count,
            is_limited=x.is_limited,
            is_published=x.is_published,
            published_at=x.published_at,
            created_at=x.created_at,
            updated_at=x.updated_at,
            channel=convert_channel(x.channel),
            category=convert_category(x.category),
            product=None,
        ) for x in objs
    ]
    return data


def convert_comics(objs: list[ComicData], is_owner: bool = False) -> list[ComicOut]:
    data = [
        ComicOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            image=x.image,
            free_pages=x.free_pages,
            pages=[ComicPageOut(path=p, url=create_comic_page_url(p)) for p in x.pages] if is_owner or not x.is_limited else [],
            view_count=x.view_count,
            like_count=x.like_count,
            is_limited=x.is_limited,
            is_published=x.is_published,
            published_at=x.published_at,
            created_at=x.created_at,
            updated_at=x.updated_at,
            channel=convert_channel(x.channel),
            category=convert_category(x.category),
            product=None,
        ) for x in objs
    ]
    return data


def convert_pictures(objs: list[PictureData], is_owner: bool = False) -> list[PictureOut]:
    data = [
        PictureOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            image=x.image,
            is_commercial=x.is_commercial,
            images=convert_picture_images(x.images) if is_owner or not x.is_limited else [],
            view_count=x.view_count,
            like_count=x.like_count,
            is_limited=x.is_limited,
            is_published=x.is_published,
            published_at=x.published_at,
            created_at=x.created_at,
            updated_at=x.updated_at,
            channel=convert_channel(x.channel),
            category=convert_category(x.category),
            product=None,
        ) for x in objs
    ]
    return data


def convert_picture_images(objs: list[PictureImageData]) -> list[PictureImageOut]:
    return [PictureImageOut(path=x.image, url=create_picture_image_url(x.image), width=x.width, height=x.height, format=x.format) for x in objs]


def convert_chats(objs: list[ChatData]) -> list[ChatOut]:
    data = [
        ChatOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            thread_count=x.thread_count,
            joined_count=x.joined_count,
            ends_on=x.ends_on,
            sale_ends_on=x.sale_ends_on,
            view_count=x.view_count,
            like_count=x.like_count,
            is_limited=x.is_limited,
            is_published=x.is_published,
            published_at=x.published_at,
            created_at=x.created_at,
            updated_at=x.updated_at,
            channel=convert_channel(x.channel),
            category=convert_category(x.category),
            product=None,
        ) for x in objs
    ]
    return data


def convert_comments(objs: list[CommentDTO]) -> list[CommentOut]:
    data = [
        CommentOut(
            ulid=x.ulid,
            like_count=x.like_count,
            text=x.text,
            is_comment_like=x.is_comment_like,
            created_at=x.created_at,
            updated_at=x.updated_at,
            author=convert_author(x.author),
            replys=convert_replys(x.replys),
        ) for x in objs
    ]
    return data


def convert_replys(objs: list[ReplyDTO]) -> list[ReplyOut]:
    data = [
        ReplyOut(
            ulid=x.ulid,
            like_count=x.like_count,
            text=x.text,
            is_comment_like=x.is_comment_like,
            created_at=x.created_at,
            updated_at=x.updated_at,
            author=convert_author(x.author),
        ) for x in objs
    ]
    return data


def convert_messages(objs: list[MessageDTO]) -> list[MessageOut]:
    data = [
        MessageOut(
            ulid=m.ulid,
            reply_count=m.reply_count,
            text=m.text,
            created_at=m.created_at,
            updated_at=m.updated_at,
            author=convert_author(m.author),
            reply_authors=[convert_author(a) for a in m.reply_authors],
            reactions=[MessageReactionOut(emoji=r.emoji, reaction_count=r.reaction_count, is_reacted=r.is_reacted) for r in m.reactions],
            poll=convert_poll(m.poll) if m.poll else None,
        ) for m in objs
    ]
    return data


def convert_poll(obj: MessagePollDTO) -> MessagePollOut:
    data = MessagePollOut(
        vote_limit=obj.vote_limit,
        voter_count=obj.voter_count,
        is_closed=obj.is_closed,
        ends_at=obj.ends_at,
        options=[MessagePollOptionOut(ulid=o.ulid, text=o.text, vote_count=o.vote_count, is_voted=o.is_voted) for o in obj.options],
    )
    return data


def convert_author(obj: AuthorDTO) -> AuthorOut:
    data = AuthorOut(
        avatar=obj.avatar,
        ulid=obj.ulid,
        nickname=obj.nickname,
        follower_count=obj.follower_count,
    )
    return data


def convert_channel(obj: ChannelData) -> ChannelOut:
    data = ChannelOut(
        ulid=obj.ulid,
        avatar=create_url(obj.avatar),
        name=obj.name,
        description=obj.description,
        is_default=obj.is_default,
        subscriber_count=obj.subscriber_count,
        owner=ChannelOwnerOut(ulid=obj.owner.ulid, nickname=obj.owner.nickname, avatar=create_url(obj.owner.avatar)),
    )
    return data


def convert_category(obj: CategoryData) -> CategoryOut:
    return CategoryOut(ulid=obj.ulid, jp_name=obj.jp_name, en_name=obj.en_name)


def convert_media_user(obj: MediaUserDTO) -> MediaUserOut:
    return MediaUserOut(is_like=obj.is_like, is_subscribe=obj.is_subscribe, is_member=obj.is_member)


def convert_hashtags(objs: list[HashtagData]) -> list[HashtagOut]:
    return [HashtagOut(ulid=x.ulid, name=x.name) for x in objs]
