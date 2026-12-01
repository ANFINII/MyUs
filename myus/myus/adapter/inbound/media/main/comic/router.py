from typing import assert_never
from ninja import File, Form, Router, UploadedFile
from django.http import HttpRequest
from myus.domain.media.common import MEDIA_PAGE_SIZE
from myus.usecase.media.main.comic.core import get_manage_comics, get_manage_comic, update_manage_comic, delete_manage_comic, create_comic, get_comics, get_comic_detail
from myus.usecase.media.main.comic.dto import ComicCreateDTO, ComicUpdateDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.enum.media import MediaSort
from .convert import convert_comics
from .schema import ComicCreateIn, ComicListOut, ComicDetailOut, ComicSeriesOut, ComicDetailsOut, ComicUpdateIn, ComicOut
from ..schema import MediaCreateOut, BulkDeleteIn
from ...interaction.comment.convert import convert_comments
from ...metadata.hashtag.convert import convert_hashtags
from ....auth.router import auth_check
from ....channel.convert import convert_channel
from ....common.schema import ErrorOut, ErrorType, Limit, Offset, SuccessOut, UploadedFiles
from ....payment.convert import convert_product
from ....user.convert import convert_media_user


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


class ManageComicAPI:
    """ManageComicAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: ComicListOut, 400: ErrorOut, 500: ErrorOut})
    def list(request: HttpRequest, search: str = "", channel: str = "", limit: Limit = MEDIA_PAGE_SIZE, offset: Offset = 0):
        log.info("request", search=search, channel=channel, limit=limit, offset=offset)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        comics_ret = get_manage_comics(user_id, search, channel, limit, offset)
        if comics_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = comics_ret.ok_value
        return 200, ComicListOut(items=convert_comics(objs, is_owner=True), total=total)

    @staticmethod
    @router.get("/{ulid}", response={200: ComicOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        comic_ret = get_manage_comic(user_id, ulid)
        if comic_ret.is_err:
            message = comic_ret.err_value.message
            match comic_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(comic_ret.err_value)

        comic, product = comic_ret.ok_value
        comic_out = convert_comics([comic], is_owner=True)[0]
        return 200, comic_out.model_copy(update={"product": convert_product(product)})

    @staticmethod
    @router.put("/{ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def put(request: HttpRequest, ulid: str, input: ComicUpdateIn = Form(...), image: UploadedFile | None = File(None), new_pages: UploadedFiles | None = File(None)):
        log.info("request", ulid=ulid, input=input, image=image, new_pages=new_pages)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = ComicUpdateDTO(**input.model_dump())
        update_ret = update_manage_comic(user_id, ulid, dto, image, new_pages or [])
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

        delete_ret = delete_manage_comic(user_id, input.ulids)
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
