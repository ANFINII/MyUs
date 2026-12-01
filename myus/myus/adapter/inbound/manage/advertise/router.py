from typing import assert_never
from ninja import File, Form, Router, UploadedFile
from django.http import HttpRequest
from myus.domain.advertise.interface import AD_PAGE_SIZE, PageOption
from myus.usecase.advertise.dto import AdvertiseCreateDTO, AdvertiseUpdateDTO
from myus.usecase.manage.advertise.core import get_manage_ads, get_manage_ad, create_manage_ad, update_manage_ad, delete_manage_ad
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, NotFoundError, ValidationError
from ...advertise.convert import convert_ads
from ...advertise.schema import AdvertiseCreateIn, AdvertiseListOut, AdvertiseOut, AdvertiseUpdateIn
from ...auth.router import auth_check
from ...common.schema import ErrorOut, ErrorType, Limit, Offset, SuccessOut
from ...media.main.schema import BulkDeleteIn, MediaCreateOut


class ManageAdvertiseAPI:
    """ManageAdvertiseAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: AdvertiseListOut, 400: ErrorOut, 500: ErrorOut})
    def list(request: HttpRequest, search: str = "", limit: Limit = AD_PAGE_SIZE, offset: Offset = 0):
        log.info("request", search=search, limit=limit, offset=offset)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ads_ret = get_manage_ads(user_id, search, PageOption(limit=limit, offset=offset))
        if ads_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = ads_ret.ok_value
        return 200, AdvertiseListOut(total=total, is_advertise=True, items=convert_ads(objs, {}))

    @staticmethod
    @router.get("/{ulid}", response={200: AdvertiseOut, 400: ErrorOut, 500: ErrorOut})
    def get(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        ad_ret = get_manage_ad(user_id, ulid)
        if ad_ret.is_err:
            message = ad_ret.err_value.message
            match ad_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ad_ret.err_value)

        advertise = ad_ret.ok_value
        return 200, convert_ads([advertise], {})[0]

    @staticmethod
    @router.post("", response={200: MediaCreateOut, 400: ErrorOut, 500: ErrorOut})
    def post(request: HttpRequest, input: AdvertiseCreateIn = Form(...), image: UploadedFile = File(...), video: UploadedFile | None = File(None)):
        log.info("request", input=input, image=image, video=video)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = AdvertiseCreateDTO(**input.model_dump())
        create_ret = create_manage_ad(user_id, dto, image, video)
        if create_ret.is_err:
            message = create_ret.err_value.message
            match create_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(create_ret.err_value)

        advertise = create_ret.ok_value
        return 200, MediaCreateOut(ulid=advertise.ulid)

    @staticmethod
    @router.put("/{ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def put(request: HttpRequest, ulid: str, input: AdvertiseUpdateIn = Form(...), image: UploadedFile | None = File(None), video: UploadedFile | None = File(None)):
        log.info("request", ulid=ulid, input=input, image=image, video=video)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = AdvertiseUpdateDTO(**input.model_dump())
        update_ret = update_manage_ad(user_id, ulid, dto, image, video)
        if update_ret.is_err:
            message = update_ret.err_value.message
            match update_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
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

        delete_ret = delete_manage_ad(user_id, input.ulids)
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
