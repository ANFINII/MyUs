from html import escape
from io import BytesIO
from PIL import Image, ImageEnhance, ImageFilter, ImageOps
from django.conf import settings
from django.core.files.storage import default_storage
from ..enum.media import MediaType


OGP_WIDTH = 1200
OGP_HEIGHT = 630
OGP_FIT_TYPES = (MediaType.AUDIO, MediaType.COMIC)


def ogp_fit_image(path: str) -> bytes:
    with default_storage.open(path) as file:
        src = ImageOps.exif_transpose(Image.open(file)).convert("RGB")

    back = ImageOps.fit(src, (OGP_WIDTH, OGP_HEIGHT)).filter(ImageFilter.GaussianBlur(40))
    back = ImageEnhance.Brightness(back).enhance(0.6)
    front = ImageOps.contain(src, (OGP_WIDTH, OGP_HEIGHT))
    back.paste(front, ((OGP_WIDTH - front.width) // 2, (OGP_HEIGHT - front.height) // 2))
    buf = BytesIO()
    back.save(buf, format="JPEG", quality=85)
    return buf.getvalue()


def ogp_html(title: str, description: str, image: str, url: str, type: str, card: str) -> str:
    page_title = escape(f"{title} | MyUs")
    desc = escape(description)
    page_url = escape(url)
    page_image = escape(image if len(image) > 0 else f"{settings.FRONTEND_URL}/image/ogp.png")
    return f"""<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<title>{page_title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{page_url}">
<meta property="og:title" content="{page_title}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="{escape(type)}">
<meta property="og:url" content="{page_url}">
<meta property="og:site_name" content="MyUs">
<meta property="og:locale" content="ja_JP">
<meta property="og:image" content="{page_image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="{escape(card)}">
</head>
<body></body>
</html>
"""
