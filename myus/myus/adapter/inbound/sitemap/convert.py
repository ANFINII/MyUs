from xml.sax.saxutils import escape
from django.conf import settings
from myus.usecase.sitemap.dto import SitemapDTO


STATIC_PATHS = ["/", "/media/video", "/media/audio", "/media/blog", "/media/comic", "/media/picture", "/media/chat", "/quip", "/menu/ranking", "/menu/overview", "/menu/guide", "/menu/userpolicy", "/menu/privacy", "/menu/commerce"]


def sitemap_xml(items: list[SitemapDTO]) -> str:
    urls = [SitemapDTO(path=path, updated_at=None) for path in STATIC_PATHS] + items
    rows = []
    for item in urls:
        lastmod = f"<lastmod>{item.updated_at.date().isoformat()}</lastmod>" if item.updated_at else ""
        rows.append(f"<url><loc>{escape(settings.FRONTEND_URL + item.path)}</loc>{lastmod}</url>")

    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(rows) + "\n</urlset>\n"
