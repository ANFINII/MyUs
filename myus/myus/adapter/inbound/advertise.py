from typing import assert_never
from ninja import Router
from django.http import HttpRequest
from myus.domain.advertise.data import AdvertiseData
from myus.usecase.advertise.core import get_global_ads, get_user_ads, increment_ad_read
from myus.usecase.user.dto import AuthorDTO
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, NotFoundError
from myus.utils.functions.common import get_client_ip
from .auth.auth import auth_check
from .common.schema import ErrorOut, ErrorType
from .media.convert import convert_author
from .schema.advertise import AdvertiseListOut, AdvertiseOut, AdvertiseReadOut
from .schema.payment import MoneyOut


class AdvertiseAPI:
    """AdvertiseAPI"""

    router = Router()

    @staticmethod
    @router.get("/global", response={200: AdvertiseListOut, 500: ErrorOut})
    def list_global(request: HttpRequest, is_video: bool):
        log.info("request", is_video=is_video)

        user_id_ret = auth_check(request)
        if user_id_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        user_id = user_id_ret.ok_value
        ret = get_global_ads(user_id, is_video)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs, author_map, is_advertise = ret.ok_value
        return 200, AdvertiseListOut(total=len(objs), is_advertise=is_advertise, items=convert_ads(objs, author_map))

    @staticmethod
    @router.get("/user/{user_ulid}", response={200: AdvertiseListOut, 500: ErrorOut})
    def list_by_user(request: HttpRequest, user_ulid: str):
        log.info("request", user_ulid=user_ulid)

        ret = get_user_ads(user_ulid)
        if ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        objs = ret.ok_value
        return 200, AdvertiseListOut(total=len(objs), is_advertise=True, items=convert_ads(objs, {}))

    @staticmethod
    @router.post("/{ulid}/read", response={200: AdvertiseReadOut, 400: ErrorOut, 500: ErrorOut})
    def post_read(request: HttpRequest, ulid: str):
        log.info("request", ulid=ulid)

        ret = increment_ad_read(ulid, get_client_ip(request))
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
        return 200, AdvertiseReadOut(view_count=view_count)


def convert_ads(objs: list[AdvertiseData], author_map: dict[int, AuthorDTO]) -> list[AdvertiseOut]:
    return [
        AdvertiseOut(
            ulid=o.ulid,
            title=o.title,
            url=o.url,
            content=o.content,
            image=o.image,
            video=o.video,
            type=o.type,
            format=o.format,
            status=o.status,
            price=MoneyOut(amount=o.price.amount, currency=o.price.currency),
            weeks=o.weeks,
            impression=o.impression,
            view_count=o.view_count,
            is_published=o.is_published,
            ends_on=o.ends_on,
            created_at=o.created_at,
            updated_at=o.updated_at,
            regions=o.regions,
            author=convert_author(author_map[o.author_id]) if o.author_id in author_map else None,
        )
        for o in objs
    ]
