from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import URLPattern, URLResolver, include, path
from config.views import serve_media, serve_private, upload_part
from myus.adapter.inbound.routers import api


def fixed_first(patterns: list[URLPattern | URLResolver]) -> list[URLPattern | URLResolver]:
    return sorted(patterns, key=lambda p: [1 if "<" in part else 0 for part in str(p.pattern).split("/")])


api_urls, api_app_name, api_namespace = api.urls

urlpatterns: list[URLPattern | URLResolver] = [
    path("api/", (fixed_first(api_urls), api_app_name, api_namespace)),
    path("admin/", admin.site.urls),
]

if settings.DEBUG:
    import debug_toolbar
    urlpatterns.insert(0, path("__debug__/", include(debug_toolbar.urls)))
    """ メディアファイルを扱う時の開発環境時の設定 """
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
    urlpatterns += [path("media/<path:path>", serve_media)]
    urlpatterns += [path("private/<str:token>", serve_private)]
    urlpatterns += [path("upload/<str:token>", upload_part)]
