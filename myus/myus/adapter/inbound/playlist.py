from typing import assert_never
from ninja import Router
from django.http import HttpRequest
from myus.usecase.playlist.core import add_playlist_audio, create_playlist, delete_playlist, get_my_playlists, get_playlist, get_user_playlists, remove_playlist_audio, update_playlist
from myus.usecase.playlist.dto import PlaylistCreateDTO, PlaylistDetailDTO, PlaylistDTO, PlaylistUpdateDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError
from .auth.auth import auth_check
from .common.schema import ErrorOut, ErrorType, SuccessOut
from .media.convert import convert_audios
from .schema.playlist import PlaylistAudioIn, PlaylistCreateOut, PlaylistDetailOut, PlaylistCreateIn, PlaylistListOut, PlaylistOut, PlaylistUpdateIn
from .user.convert import convert_author


class PlaylistAPI:
    """PlaylistAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: PlaylistListOut, 400: ErrorOut, 500: ErrorOut})
    def list(request: HttpRequest):
        log.info("request")

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = get_my_playlists(user_id)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs = ret.ok_value
        return 200, PlaylistListOut(items=convert_playlists(objs))

    @staticmethod
    @router.post("", response={200: PlaylistCreateOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: PlaylistCreateIn):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = create_playlist(user_id, PlaylistCreateDTO(**input.model_dump()))
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        new_ulid = ret.ok_value
        return 200, PlaylistCreateOut(ulid=new_ulid)

    @staticmethod
    @router.get("/user/{user_ulid}", response={200: PlaylistListOut, 400: ErrorOut, 500: ErrorOut})
    def list_user(request: HttpRequest, user_ulid: str):
        log.info("request", user_ulid=user_ulid)

        ret = get_user_playlists(user_ulid)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        objs = ret.ok_value
        return 200, PlaylistListOut(items=convert_playlists(objs))

    @staticmethod
    @router.get("/{ulid}", response={200: PlaylistDetailOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        ret = get_playlist(user_id, ulid)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        obj = ret.ok_value
        return 200, convert_playlist_detail(obj)

    @staticmethod
    @router.put("/{ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update(request: HttpRequest, ulid: str, input: PlaylistUpdateIn):
        log.info("request", ulid=ulid, input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = update_playlist(user_id, ulid, PlaylistUpdateDTO(**input.model_dump()))
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.delete("/{ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def delete(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = delete_playlist(user_id, ulid)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.post("/{ulid}/audio", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def add_audio(request: HttpRequest, ulid: str, input: PlaylistAudioIn):
        log.info("request", ulid=ulid, input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = add_playlist_audio(user_id, ulid, input.audio_ulid)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.delete("/{ulid}/audio/{audio_ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def remove_audio(request: HttpRequest, ulid: str, audio_ulid: str):
        log.info("request", ulid=ulid, audio_ulid=audio_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = remove_playlist_audio(user_id, ulid, audio_ulid)
        if ret.is_err:
            message = ret.err_value.message
            match ret.err_value:
                case ForbiddenError():
                    return 400, ErrorOut(type=ErrorType.FORBIDDEN, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ret.err_value)

        return 200, SuccessOut(message="OK")


def convert_playlists(objs: list[PlaylistDTO]) -> list[PlaylistOut]:
    data = [
        PlaylistOut(
            ulid=x.ulid,
            title=x.title,
            description=x.description,
            image=x.image,
            is_published=x.is_published,
            count=x.count,
            updated_at=x.updated_at,
            audio_ulids=x.audio_ulids,
        ) for x in objs
    ]
    return data


def convert_playlist_detail(obj: PlaylistDetailDTO) -> PlaylistDetailOut:
    data = PlaylistDetailOut(
        ulid=obj.ulid,
        title=obj.title,
        description=obj.description,
        image=obj.image,
        thumbnail_ulid=obj.thumbnail_ulid,
        is_published=obj.is_published,
        is_owner=obj.is_owner,
        updated_at=obj.updated_at,
        author=convert_author(obj.author),
        audios=convert_audios(obj.audios),
    )
    return data
