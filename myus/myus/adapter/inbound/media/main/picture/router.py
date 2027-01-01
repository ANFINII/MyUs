from typing import assert_never
from ninja import File, Form, Query, Router, UploadedFile
from django.http import HttpRequest
from myus.usecase.media.main.picture.core import get_pictures_me, get_picture_me, update_picture, delete_pictures, create_picture, get_pictures, get_picture_download_url, get_picture_detail
from myus.usecase.media.main.picture.dto import PictureCreateDTO, PictureUpdateDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, ForbiddenError, NotFoundError, ValidationError
from myus.utils.enum.error import ErrorType
from .convert import convert_pictures, convert_picture_images
from .schema import PictureCreateIn, PictureUrlOut, PictureListOut, PictureDetailOut, PictureDetailsOut, PictureUpdateIn, PictureOut
from ..schema import MediaCreateOut, MediaSeriesOut
from ...convert import convert_media_filter
from ...interaction.comment.convert import convert_comments
from ...metadata.category.convert import convert_category
from ...metadata.hashtag.convert import convert_hashtags
from ....auth.router import auth_check
from ....channel.convert import convert_channel
from ....common.schema import BulkDeleteIn, ErrorOut, SearchIn, SuccessOut, UploadedFiles
from ....payment.convert import convert_product
from ....user.convert import convert_media_user


class PictureAPI:
    """PictureAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: MediaCreateOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: PictureCreateIn = Form(...), thumbnail: UploadedFile = File(...), images: UploadedFiles = File(...)):
        log.info("request", input=input, thumbnail=thumbnail, images=images)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = PictureCreateDTO(**input.model_dump())
        obj_ret = create_picture(user_id=user_id, input=dto, thumbnail=thumbnail, images=images)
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
    @router.get("/me", response={200: PictureListOut, 400: ErrorOut, 500: ErrorOut})
    def list_me(request: HttpRequest, input: Query[SearchIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        objs_ret = get_pictures_me(user_id, input.search, input.channel, input.category, input.is_limited, input.is_published, input.column, input.is_asc, input.limit, input.offset)
        if objs_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = objs_ret.ok_value
        return 200, PictureListOut(total=total, items=convert_pictures(objs, is_owner=True))

    @staticmethod
    @router.get("/me/{ulid}", response={200: PictureOut, 400: ErrorOut, 500: ErrorOut})
    def get_me(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        obj_ret = get_picture_me(user_id, ulid)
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
        picture_out = convert_pictures([obj], is_owner=True)[0]
        return 200, picture_out.model_copy(update={"product": convert_product(product)})

    @staticmethod
    @router.get("", response={200: PictureListOut, 500: ErrorOut})
    def list(request: HttpRequest, input: Query[SearchIn]):
        log.info("request", input=input)
        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        objs_ret = get_pictures(user_id=user_id, search=input.search, sort=input.sort, limit=input.limit, offset=input.offset, input=convert_media_filter(input, user_id))
        if objs_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = objs_ret.ok_value
        data = PictureListOut(total=total, items=convert_pictures(objs))
        return 200, data

    @staticmethod
    @router.get("/{ulid}", response={200: PictureDetailsOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest, ulid: str, search: str = ""):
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

        list_ret = get_pictures(id=obj.id, search=search)
        if list_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, _ = list_ret.ok_value
        series_ret = get_pictures(media_ids=obj.series.media_ids, limit=0)
        if series_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        series_objs, _ = series_ret.ok_value

        data = PictureDetailsOut(
            detail=PictureDetailOut(
                ulid=obj.ulid,
                title=obj.title,
                content=obj.content,
                thumbnail=obj.thumbnail,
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
                category=convert_category(obj.category),
                mediaUser=convert_media_user(obj.mediaUser),
            ),
            list=convert_pictures(objs),
            series=MediaSeriesOut(ulid=obj.series.ulid, title=obj.series.title, items=convert_pictures(series_objs)),
        )

        return 200, data

    @staticmethod
    @router.put("/{ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update(request: HttpRequest, ulid: str, input: PictureUpdateIn = Form(...), thumbnail: UploadedFile | None = File(None), new_images: UploadedFiles | None = File(None)):
        log.info("request", ulid=ulid, input=input, thumbnail=thumbnail, new_images=new_images)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = PictureUpdateDTO(**input.model_dump())
        update_ret = update_picture(user_id, ulid, dto, thumbnail, new_images or [])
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

        delete_ret = delete_pictures(user_id, input.ulids)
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
    @router.get("/{ulid}/download", response={200: PictureUrlOut, 400: ErrorOut, 500: ErrorOut})
    def get_download_url(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        url_ret = get_picture_download_url(user_id, ulid)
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
        return 200, PictureUrlOut(url=url)
