import re
from html import unescape
from django.core.files.storage import default_storage
from .common import plain_text
from .image import compose_image
from ..constants.image import OGP_WIDTH, OGP_HEIGHT, OGP_QUALITY
from ..enum.media import MediaType


OGP_BODY_MAX = 5000
OGP_FIT_TYPES = (MediaType.AUDIO, MediaType.COMIC)


def ogp_fit_image(path: str) -> bytes:
    with default_storage.open(path) as file:
        return compose_image(file, OGP_WIDTH, OGP_HEIGHT, "JPEG", OGP_QUALITY)


def ogp_text(html: str) -> str:
    html = re.sub(r"<(script|style)\b[^<>]*>[^<]*</\1>", " ", html, flags=re.I)
    html = re.sub(r"</(p|h[1-6]|li|div|blockquote|pre|tr)>|<br\s*/?>", " ", html, flags=re.I)
    text = unescape(plain_text(html))
    return re.sub(r"\s+", " ", text).strip()[:OGP_BODY_MAX]
