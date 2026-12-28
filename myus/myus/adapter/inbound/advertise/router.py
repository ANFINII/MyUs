from typing import assert_never
from ninja import Router, File, Form, Query, UploadedFile
from django.http import HttpRequest
from myus.domain.advertise.interface import PageOption
from myus.usecase.advertise.core import get_global_advertises, get_personal_advertises, increment_advertise_view, create_advertise_log, get_advertises_me, get_advertise_me, create_advertise, update_advertise, delete_advertises, cancel_advertise, get_advertise_report
from myus.usecase.advertise.dto import AdvertiseCreateDTO, AdvertiseUpdateDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, NotFoundError, ValidationError
from myus.utils.enum.error import ErrorType
from myus.utils.functions.common import get_client_ip
from .convert import convert_advertises
from .schema import AdvertiseSearchIn, AdvertiseListOut, AdvertiseViewOut, AdvertiseLogIn, AdvertiseCreateIn, AdvertiseCreateOut, AdvertiseOut, AdvertiseUpdateIn, AdvertiseReportOut, AdvertiseReportSourceOut, AdvertiseReportMediaOut
from ..auth.router import auth_check
from ..common.schema import BulkDeleteIn, ErrorOut, SuccessOut


class AdvertiseAPI:
    """AdvertiseAPI"""

    router = Router()

    @staticmethod
    @router.post("", response={200: AdvertiseCreateOut, 400: ErrorOut, 500: ErrorOut})
    def create(request: HttpRequest, input: AdvertiseCreateIn = Form(...), image: UploadedFile = File(...), video: UploadedFile | None = File(None)):
        log.info("request", input=input, image=image, video=video)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = AdvertiseCreateDTO(**input.model_dump())
        create_ret = create_advertise(user_id, dto, image, video)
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

        obj = create_ret.ok_value
        return 200, AdvertiseCreateOut(ulid=obj.ulid)

    @staticmethod
    @router.get("/me", response={200: AdvertiseListOut, 400: ErrorOut, 500: ErrorOut})
    def list_me(request: HttpRequest, input: Query[AdvertiseSearchIn]):
        log.info("request", input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        objs_ret = get_advertises_me(user_id, input.search, input.type, PageOption(limit=input.limit, offset=input.offset))
        if objs_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, total = objs_ret.ok_value
        return 200, AdvertiseListOut(total=total, is_advertise=True, items=convert_advertises(objs, {}))

    @staticmethod
    @router.get("/personal/{user_ulid}", response={200: AdvertiseListOut, 500: ErrorOut})
    def list_personal(request: HttpRequest, user_ulid: str):
        log.info("request", user_ulid=user_ulid)

        ret = get_personal_advertises(user_ulid)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, author_map = ret.ok_value
        return 200, AdvertiseListOut(total=len(objs), is_advertise=True, items=convert_advertises(objs, author_map))

    @staticmethod
    @router.get("/global", response={200: AdvertiseListOut, 500: ErrorOut})
    def list_global(request: HttpRequest, is_video: bool):
        log.info("request", is_video=is_video)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        ret = get_global_advertises(user_id, is_video, get_client_ip(request))
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, author_map, is_advertise = ret.ok_value
        return 200, AdvertiseListOut(total=len(objs), is_advertise=is_advertise, items=convert_advertises(objs, author_map))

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

        ad_ret = get_advertise_me(user_id, ulid)
        if ad_ret.is_err:
            message = ad_ret.err_value.message
            match ad_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(ad_ret.err_value)

        obj = ad_ret.ok_value
        return 200, convert_advertises([obj], {})[0]

    @staticmethod
    @router.put("/{ulid}", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def update(request: HttpRequest, ulid: str, input: AdvertiseUpdateIn = Form(...), image: UploadedFile | None = File(None), video: UploadedFile | None = File(None)):
        log.info("request", ulid=ulid, input=input, image=image, video=video)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        dto = AdvertiseUpdateDTO(**input.model_dump())
        update_ret = update_advertise(user_id, ulid, dto, image, video)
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

        delete_ret = delete_advertises(user_id, input.ulids)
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

    @staticmethod
    @router.post("/{ulid}/cancel", response={200: SuccessOut, 400: ErrorOut, 500: ErrorOut})
    def cancel(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        cancel_ret = cancel_advertise(user_id, ulid)
        if cancel_ret.is_err:
            message = cancel_ret.err_value.message
            match cancel_ret.err_value:
                case ValidationError():
                    return 400, ErrorOut(type=ErrorType.VALIDATION, message=message)
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(cancel_ret.err_value)

        return 200, SuccessOut(message="OK")

    @staticmethod
    @router.post("/{ulid}/view", response={200: AdvertiseViewOut, 400: ErrorOut, 500: ErrorOut})
    def create_view(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        ret = increment_advertise_view(ulid, get_client_ip(request))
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
        return 200, AdvertiseViewOut(view_count=view_count)

    @staticmethod
    @router.post("/{ulid}/log", response={200: None, 400: ErrorOut, 500: ErrorOut})
    def create_log(request: HttpRequest, ulid: str, input: AdvertiseLogIn):
        log.info("request", ulid=ulid, input=input)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        ret = create_advertise_log(user_id, ulid, input.media_type, input.media_ulid, input.type, input.source, get_client_ip(request))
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

    @staticmethod
    @router.get("/{ulid}/report", response={200: AdvertiseReportOut, 400: ErrorOut, 500: ErrorOut})
    def get_report(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        if user_id is None:
            return 400, ErrorOut(type=ErrorType.UNAUTHENTICATED, message="Unauthorized")

        report_ret = get_advertise_report(user_id, ulid)
        if report_ret.is_err:
            message = report_ret.err_value.message
            match report_ret.err_value:
                case NotFoundError():
                    return 400, ErrorOut(type=ErrorType.NOT_FOUND, message=message)
                case FatalError():
                    return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")
                case _:
                    assert_never(report_ret.err_value)

        report = report_ret.ok_value
        return 200, AdvertiseReportOut(
            play_count=report.play_count,
            charged_play_count=report.charged_play_count,
            click_count=report.click_count,
            charged_click_count=report.charged_click_count,
            counted_from=report.counted_from,
            play_counts=report.play_counts,
            click_counts=report.click_counts,
            sources=[AdvertiseReportSourceOut(source=s.source, count=s.count) for s in report.sources],
            medias=[AdvertiseReportMediaOut(media_type=m.media_type, count=m.count) for m in report.medias],
        )
