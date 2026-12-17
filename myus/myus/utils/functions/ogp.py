import re
from html import unescape
from io import BytesIO
from PIL import Image, ImageEnhance, ImageFilter, ImageOps
from django.core.files.storage import default_storage
from django.utils.html import strip_tags
from ..enum.media import MediaType


OGP_WIDTH = 1200
OGP_HEIGHT = 630
OGP_BODY_MAX = 5000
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


def ogp_text(html: str) -> str:
    html = re.sub(r"<(script|style)\b.*?</\1>", " ", html, flags=re.S | re.I)
    html = re.sub(r"</(p|h[1-6]|li|div|blockquote|pre|tr)>|<br\s*/?>", " ", html, flags=re.I)
    text = unescape(strip_tags(html))
    return re.sub(r"\s+", " ", text).strip()[:OGP_BODY_MAX]
