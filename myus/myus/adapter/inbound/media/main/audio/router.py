from typing import assert_never
from ninja import File, Form, Query, Router, UploadedFile
from django.http import HttpRequest
from myus.usecase.media.main.audio.core import get_audios_me, get_audio_me, update_audio, delete_audios, create_audio, get_audios, get_audio_detail, get_hires_ulids, get_hires_url, get_member_audio_ulids
from myus.usecase.media.main.audio.dto import AudioCreateDTO, AudioUpdateDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.enum.error import ErrorType
from .convert import convert_audios, convert_hires
from .schema import AudioCreateIn, HiresListOut, HiresUrlOut, AudioListOut, AudioDetailOut, AudioDetailsOut, AudioUpdateIn, AudioOut
from ..schema import MediaCreateOut, MediaSeriesOut
from ...convert import convert_media_filter
from ...interaction.comment.convert import convert_comments
from ...metadata.category.convert import convert_category
from ...metadata.hashtag.convert import convert_hashtags
from ....auth.router import auth_check
from ....channel.convert import convert_channel
from ....common.schema import BulkDeleteIn, ErrorOut, SearchIn, SuccessOut
from ....payment.convert import convert_product
from ....user.convert import convert_media_user


class AudioAPI:
    """AudioAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: MediaCreateOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: AudioCreateIn = Form(...), audio: UploadedFile = File(...), thumbnail: UploadedFile = File(...), hires: UploadedFile | None = File(None)):
        log.info("request", input=input, audio=audio, hires=hires)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = AudioCreateDTO(**input.model_dump())
        obj_ret = create_audio(user_id=user_id, input=dto, audio=audio, thumbnail=thumbnail, hires=hires)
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
    @router.get("/me", response={200: AudioListOut, 400: ErrorOut, 500: ErrorOut})
    def list_me(request: HttpRequest, input: Query[SearchIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        objs_ret = get_audios_me(user_id, input.search, input.channel, input.category, input.is_limited, input.is_published, input.column, input.is_asc, input.limit, input.offset)
        if objs_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = objs_ret.ok_value
        return 200, AudioListOut(total=total, items=convert_audios(objs, is_owner=True))

    @staticmethod
    @router.get("/me/{ulid}", response={200: AudioOut, 400: ErrorOut, 500: ErrorOut})
    def get_me(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        obj_ret = get_audio_me(user_id, ulid)
        if obj_ret.is_err:
            message = obj_ret.err_value.message
            match obj_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(obj_ret.err_value)

        obj, product = obj_ret.ok_value
        audio_out = convert_audios([obj], is_owner=True)[0]
        return 200, audio_out.model_copy(update={"hires": convert_hires(obj.hires), "product": convert_product(product)})

    @staticmethod
    @router.get("", response={200: AudioListOut, 500: ErrorOut})
    def list(request: HttpRequest, input: Query[SearchIn]):
        log.info("request", input=input)
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        objs_ret = get_audios(user_id=user_id, search=input.search, sort=input.sort, limit=input.limit, offset=input.offset, input=convert_media_filter(input, user_id))
        if objs_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = objs_ret.ok_value
        member_ret = get_member_audio_ulids(user_id, objs)
        if member_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        data = AudioListOut(total=total, items=convert_audios(objs, unlocked=frozenset(member_ret.ok_value)))
        return 200, data

    @staticmethod
    @router.get("/{ulid}", response={200: AudioDetailsOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest, ulid: str, search: str = ""):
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

        list_ret = get_audios(id=obj.id, search=search)
        if list_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, _ = list_ret.ok_value
        series_ret = get_audios(media_ids=obj.series.media_ids, limit=0)
        if series_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        series_objs, _ = series_ret.ok_value
        member_ret = get_member_audio_ulids(user_id, objs + series_objs)
        if member_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        unlocked = frozenset(member_ret.ok_value)
        data = AudioDetailsOut(
            detail=AudioDetailOut(
                ulid=obj.ulid,
                title=obj.title,
                content=obj.content,
                lyric=obj.lyric,
                thumbnail=obj.thumbnail,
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
                category=convert_category(obj.category),
                mediaUser=convert_media_user(obj.mediaUser),
            ),
            list=convert_audios(objs, unlocked=unlocked),
            series=MediaSeriesOut(ulid=obj.series.ulid, title=obj.series.title, items=convert_audios(series_objs, unlocked=unlocked)),
        )

        return 200, data

    @staticmethod
    @router.put("/{ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update(request: HttpRequest, ulid: str, input: AudioUpdateIn = Form(...), thumbnail: UploadedFile | None = File(None), audio: UploadedFile | None = File(None), hires: UploadedFile | None = File(None)):
        log.info("request", ulid=ulid, input=input, thumbnail=thumbnail, audio=audio, hires=hires)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = AudioUpdateDTO(**input.model_dump())
        update_ret = update_audio(user_id, ulid, dto, thumbnail, audio, hires)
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

        delete_ret = delete_audios(user_id, input.ulids)
        if delete_ret.is_err:
            message = delete_ret.err_value.message
            match delete_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(delete_ret.err_value)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.get("/hires", response={200: HiresListOut, 400: ErrorOut, 500: ErrorOut})
    def list_hires(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ulids_ret = get_hires_ulids(user_id)
        if ulids_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        ulids = ulids_ret.ok_value
        return 200, HiresListOut(ulids=ulids)

    @staticmethod
    @router.get("/{ulid}/hires", response={200: HiresUrlOut, 400: ErrorOut, 500: ErrorOut})
    def get_hires(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        url_ret = get_hires_url(user_id, ulid, is_stream=True)
        if url_ret.is_err:
            message = url_ret.err_value.message
            match url_ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(url_ret.err_value)

        url = url_ret.ok_value
        return 200, HiresUrlOut(url=url)

    @staticmethod
    @router.get("/{ulid}/hires/download", response={200: HiresUrlOut, 400: ErrorOut, 500: ErrorOut})
    def get_hires_download_url(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        url_ret = get_hires_url(user_id, ulid, is_stream=False)
        if url_ret.is_err:
            message = url_ret.err_value.message
            match url_ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(url_ret.err_value)

        url = url_ret.ok_value
        return 200, HiresUrlOut(url=url)
