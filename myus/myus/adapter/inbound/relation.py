from typing import assert_never
from ninja import Router
from django.http import HttpRequest
from myus.usecase.dto.relation import RelationMediaDTO, RelationParentDTO
from myus.usecase.relation.core import get_media_relation, get_relation_children, get_manage_relation, update_manage_relation, delete_manage_relation
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.enum.media import MediaType
from .auth import auth_check
from .media import convert_videos, convert_audios, convert_blogs, convert_comics, convert_pictures, convert_chats
from .schema.common import ErrorOut, ErrorType, SuccessOut
from .schema.media.output import HomeOut
from .schema.relation import RelationDetailOut, RelationChildrenOut, RelationIn, RelationMediaOut, RelationParentListOut


class RelationAPI:
    """RelationAPI"""

    router = Router()

    @staticmethod
    @router.get("/{media_type}/{ulid}", response={200: RelationDetailOut, 400: ErrorOut, 500: ErrorOut})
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
        return 200, RelationDetailOut(count=obj.count, parents=convert_relation_medias(obj.parents))

    @staticmethod
    @router.get("/{media_type}/{ulid}/children", response={200: RelationChildrenOut, 400: ErrorOut, 500: ErrorOut})
    def children(request: HttpRequest, media_type: MediaType, ulid: str):
        log.info("request", media_type=media_type, ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        ret = get_relation_children(user_id, media_type, ulid)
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
        data = RelationChildrenOut(
            is_owner=obj.is_owner,
            parent=RelationMediaOut(media_type=obj.parent.media_type, ulid=obj.parent.ulid, title=obj.parent.title),
            children=HomeOut(
                videos=convert_videos(obj.children.videos),
                audios=convert_audios(obj.children.audios),
                blogs=convert_blogs(obj.children.blogs),
                comics=convert_comics(obj.children.comics),
                pictures=convert_pictures(obj.children.pictures),
                chats=convert_chats(obj.children.chats),
            ),
        )

        return 200, data


class ManageRelationAPI:
    """ManageRelationAPI"""

    router = Router()

    @staticmethod
    @router.get("/{media_type}/{ulid}", response={200: RelationParentListOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest, media_type: MediaType, ulid: str):
        log.info("request", media_type=media_type, ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = get_manage_relation(user_id, media_type, ulid)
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

        objs = ret.ok_value
        return 200, RelationParentListOut(items=convert_relation_medias(objs))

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
        ret = update_manage_relation(user_id, media_type, ulid, parents)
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
    @router.delete("/{media_type}/{ulid}/children/{child_type}/{child_ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def delete(request: HttpRequest, media_type: MediaType, ulid: str, child_type: MediaType, child_ulid: str):
        log.info("request", media_type=media_type, ulid=ulid, child_type=child_type, child_ulid=child_ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ret = delete_manage_relation(user_id, media_type, ulid, child_type, child_ulid)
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


def convert_relation_medias(objs: list[RelationMediaDTO]) -> list[RelationMediaOut]:
    data = [RelationMediaOut(media_type=x.media_type, ulid=x.ulid, title=x.title) for x in objs]
    return data
