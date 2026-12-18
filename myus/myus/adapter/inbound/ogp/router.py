from ninja import Router
from django.http import HttpRequest, HttpResponse
from myus.usecase.ogp.core import get_media_ogp, get_media_ogp_image, get_playlist_ogp, get_quip_ogp, get_series_ogp, get_userpage_ogp
from myus.usecase.ogp.dto import OgpDTO
from myus.utils.common.result import FindError, Result
from myus.utils.functions.map import path_media_type
from myus.utils.functions.ogp import OGP_FIT_TYPES
from .convert import ogp_html


class OgpAPI:
    """OgpAPI"""

    router = Router()

    @staticmethod
    @router.get("/media/{media_path}/{ulid}")
    def get_media(request: HttpRequest, media_path: str, ulid: str):
        media_type = path_media_type(media_path)
        if media_type is None:
            return HttpResponse(status=400)

        return ogp_response(get_media_ogp(media_type, ulid))

    @staticmethod
    @router.get("/userpage/{ulid}")
    def get_userpage(request: HttpRequest, ulid: str):
        return ogp_response(get_userpage_ogp(ulid))

    @staticmethod
    @router.get("/series/{ulid}")
    def get_series(request: HttpRequest, ulid: str):
        return ogp_response(get_series_ogp(ulid))

    @staticmethod
    @router.get("/playlist/{ulid}")
    def get_playlist(request: HttpRequest, ulid: str):
        return ogp_response(get_playlist_ogp(ulid))

    @staticmethod
    @router.get("/quip/{ulid}")
    def get_quip(request: HttpRequest, ulid: str):
        return ogp_response(get_quip_ogp(ulid))

    @staticmethod
    @router.get("/image/{media_path}/{ulid}")
    def get_media_image(request: HttpRequest, media_path: str, ulid: str):
        media_type = path_media_type(media_path)
        if media_type is None or media_type not in OGP_FIT_TYPES:
            return HttpResponse(status=400)

        image_ret = get_media_ogp_image(media_type, ulid)
        if image_ret.is_err:
            return HttpResponse(status=400)

        image = image_ret.ok_value
        return HttpResponse(image, content_type="image/jpeg")


def ogp_response(data_ret: Result[OgpDTO, FindError]) -> HttpResponse:
    if data_ret.is_err:
        return HttpResponse(status=400)

    data = data_ret.ok_value
    html = ogp_html(data)
    return HttpResponse(html, content_type="text/html; charset=utf-8")
