from ninja import Router
from django.http import HttpRequest, HttpResponse
from myus.usecase.ogp.core import get_media_ogp
from myus.utils.functions.map import path_media_type
from myus.utils.functions.ogp import ogp_html


class OgpAPI:
    """OgpAPI"""

    router = Router()

    @staticmethod
    @router.get("/media/{media_path}/{ulid}")
    def get_media(request: HttpRequest, media_path: str, ulid: str):
        media_type = path_media_type(media_path)
        if media_type is None:
            return HttpResponse(status=400)

        data_ret = get_media_ogp(media_type, ulid)
        if data_ret.is_err:
            return HttpResponse(status=400)

        data = data_ret.ok_value
        html = ogp_html(data.title, data.description, data.image, data.url, data.type, data.card)
        return HttpResponse(html, content_type="text/html; charset=utf-8")
