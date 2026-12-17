from ninja import Router
from django.http import HttpRequest, HttpResponse
from myus.usecase.sitemap.core import get_sitemap
from .convert import sitemap_xml


class SitemapAPI:
    """SitemapAPI"""

    router = Router()

    @staticmethod
    @router.get("")
    def get(request: HttpRequest):
        items_ret = get_sitemap()
        if items_ret.is_err:
            return HttpResponse(status=500)

        items = items_ret.ok_value
        return HttpResponse(sitemap_xml(items), content_type="application/xml; charset=utf-8")
