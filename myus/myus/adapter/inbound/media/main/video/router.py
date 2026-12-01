from typing import assert_never
from ninja import File, Form, Router, UploadedFile
from django.http import HttpRequest
from myus.domain.media.common import MEDIA_PAGE_SIZE
from myus.usecase.media.main.video.core import get_manage_videos, get_manage_video, update_manage_video, delete_manage_video, create_video, start_video_upload, get_video_upload_part_urls, complete_video_upload, get_videos, get_video_detail
from myus.usecase.media.main.video.dto import VideoCreateDTO, VideoUploadCreateDTO, VideoUploadPartDTO, VideoUploadCompleteDTO, VideoUpdateDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.constants.upload import UploadPartData
from myus.utils.enum.media import MediaSort
from .convert import convert_videos
from .schema import VideoCreateIn, VideoUploadCreateIn, VideoUploadPartIn, VideoUploadCompleteIn, VideoUploadOut, VideoUploadPartOut, VideoListOut, VideoDetailOut, VideoSeriesOut, VideoDetailsOut, VideoUpdateIn, VideoOut
from ..schema import MediaCreateOut, BulkDeleteIn
from ...interaction.comment.convert import convert_comments
from ...metadata.hashtag.convert import convert_hashtags
from ....auth.router import auth_check
from ....channel.convert import convert_channel
from ....common.schema import ErrorOut, ErrorType, Limit, Offset, SuccessOut
from ....user.convert import convert_media_user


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


class ManageVideoAPI:
    """ManageVideoAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: VideoListOut, 400: ErrorOut, 500: ErrorOut})
    def list(request: HttpRequest, search: str = "", channel: str = "", limit: Limit = MEDIA_PAGE_SIZE, offset: Offset = 0):
        log.info("request", search=search, channel=channel, limit=limit, offset=offset)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        videos_ret = get_manage_videos(user_id, search, channel, limit, offset)
        if videos_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = videos_ret.ok_value
        return 200, VideoListOut(items=convert_videos(objs, is_owner=True), total=total)

    @staticmethod
    @router.get("/{ulid}", response={200: VideoOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        video_ret = get_manage_video(user_id, ulid)
        if video_ret.is_err:
            message = video_ret.err_value.message
            match video_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(video_ret.err_value)

        video = video_ret.ok_value
        return 200, convert_videos([video], is_owner=True)[0]

    @staticmethod
    @router.put("/{ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def put(request: HttpRequest, ulid: str, input: VideoUpdateIn = Form(...), image: UploadedFile | None = File(None)):
        log.info("request", ulid=ulid, input=input, image=image)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = VideoUpdateDTO(**input.model_dump())
        update_ret = update_manage_video(user_id, ulid, dto, image)
        if update_ret.is_err:
            message = update_ret.err_value.message
            match update_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(update_ret.err_value)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.delete("", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def delete(request: HttpRequest, input: BulkDeleteIn):
        log.info("request", ulids=input.ulids)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        delete_ret = delete_manage_video(user_id, input.ulids)
        if delete_ret.is_err:
            message = delete_ret.err_value.message
            match delete_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(delete_ret.err_value)

        return 200, SuccessOut(message="OK")
