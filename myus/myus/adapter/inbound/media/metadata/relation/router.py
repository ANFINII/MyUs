from typing import assert_never
from ninja import Router
from django.http import HttpRequest
from myus.usecase.media.main.audio.core import get_member_audio_ulids
from myus.usecase.media.metadata.relation.core import get_media_relation, get_relation_children, update_relation, delete_relation
from myus.usecase.media.metadata.relation.dto import RelationParentDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.enum.error import ErrorType
from myus.utils.enum.media import MediaSort, MediaType
from .convert import convert_relation_items
from .schema import RelationOut, RelationChildrenOut, RelationIn, RelationParentOut
from ...main.audio.convert import convert_audios
from ...main.blog.convert import convert_blogs
from ...main.chat.convert import convert_chats
from ...main.comic.convert import convert_comics
from ...main.picture.convert import convert_pictures
from ...main.video.convert import convert_videos
from ...schema import HomeOut
from ....auth.router import auth_check
from ....common.schema import ErrorOut, SuccessOut


class RelationAPI:
    """RelationAPI"""

    router = Router()

    @staticmethod
    @router.get("/{media_type}/{ulid}", response={200: RelationOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest, media_type: MediaType, ulid: str):
        log.info("request", media_type=media_type, ulid=ulid)

        ret = get_media_relation(media_type, ulid)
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
        return 200, RelationOut(count=obj.count, parents=convert_relation_items(obj.parents))

    @staticmethod
    @router.put("/{media_type}/{ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update(request: HttpRequest, media_type: MediaType, ulid: str, input: RelationIn):
        log.info("request", media_type=media_type, ulid=ulid, input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        parents = [RelationParentDTO(media_type=p.media_type, ulid=p.ulid) for p in input.parents]
        ret = update_relation(user_id, media_type, ulid, parents)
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

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.get("/{media_type}/{ulid}/children", response={200: RelationChildrenOut, 400: ErrorOut, 500: ErrorOut})
    def list_child(request: HttpRequest, media_type: MediaType, ulid: str, sort: MediaSort):
        log.info("request", media_type=media_type, ulid=ulid, sort=sort)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        ret = get_relation_children(user_id, media_type, ulid, sort)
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
        member_ret = get_member_audio_ulids(user_id, obj.children.audios)
        if member_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        data = RelationChildrenOut(
            is_owner=obj.is_owner,
            parent=RelationParentOut(media_type=obj.parent.media_type, ulid=obj.parent.ulid, title=obj.parent.title, thumbnail=obj.parent.thumbnail, channel_name=obj.parent.channel_name, channel_avatar=obj.parent.channel_avatar, published_at=obj.parent.published_at),
            children=HomeOut(
                videos=convert_videos(obj.children.videos),
                audios=convert_audios(obj.children.audios, unlocked=frozenset(member_ret.ok_value)),
                blogs=convert_blogs(obj.children.blogs),
                comics=convert_comics(obj.children.comics),
                pictures=convert_pictures(obj.children.pictures),
                chats=convert_chats(obj.children.chats),
            ),
        )

        return 200, data

    @staticmethod
    @router.delete("/{media_type}/{ulid}/children/{child_type}/{child_ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def delete_child(request: HttpRequest, media_type: MediaType, ulid: str, child_type: MediaType, child_ulid: str):
        log.info("request", media_type=media_type, ulid=ulid, child_type=child_type, child_ulid=child_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = delete_relation(user_id, media_type, ulid, child_type, child_ulid)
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
