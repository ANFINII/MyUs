import base64
import hashlib
import hmac
import html
import posixpath
import re
import time
from django_ulid.models import ulid
from django.conf import settings
from django.http import HttpRequest
from .map import locale_path
from ..constants.upload import MEDIA_TOKEN_PATHS, MEDIA_TOKEN_STEP_SECONDS
from ..enum.i18n import Locale


def new_ulid() -> str:
    return str(ulid.new())


def create_media_token(path: str) -> str:
    expires = (int(time.time()) // MEDIA_TOKEN_STEP_SECONDS + 2) * MEDIA_TOKEN_STEP_SECONDS
    directory, name = posixpath.split(path)
    scope = posixpath.join(directory, re.split(r"[_.]", name)[0])
    digest = hmac.new(settings.MEDIA_TOKEN_SECRET.encode(), f"{expires}/{scope}".encode(), hashlib.sha256).digest()
    return f"{expires}.{base64.urlsafe_b64encode(digest).decode().rstrip('=')}"


def create_url(path: str) -> str:
    if path == "":
        return ""

    if settings.MEDIA_TOKEN_SECRET == "" or not path.startswith(MEDIA_TOKEN_PATHS):
        return f"{settings.MEDIA_BASE_URL}{path}"

    return f"{settings.MEDIA_BASE_URL}{create_media_token(path)}/{path}"


def create_frontend_url(locale: Locale) -> str:
    return f"{settings.FRONTEND_URL}{locale_path(locale)}"


def get_client_ip(request: HttpRequest) -> str:
    remote_addr = str(request.META.get("REMOTE_ADDR", ""))
    forwarded_for = str(request.META.get("HTTP_X_FORWARDED_FOR", ""))
    num_proxies = settings.NINJA_NUM_PROXIES
    if num_proxies == 0 or not forwarded_for:
        return remote_addr

    addrs = [addr.strip() for addr in forwarded_for.split(",")]
    return addrs[-min(num_proxies, len(addrs))]


def get_mention_ulids(html: str) -> list[str]:
    tags = re.findall(r'<span[^>]*data-type="mention"[^>]*>', html)
    ulids = [m.group(1) for t in tags if (m := re.search(r'data-id="([0-9A-Z]{26})"', t))]
    return list(dict.fromkeys(ulids))


def remove_ai_heads(html: str) -> str:
    return re.sub(r"<div[^>]*data-ai-head[^>]*>.*?</div>", "", html, flags=re.S)


def html_text(value: str) -> str:
    text = re.sub(r"<br\s*/?>|</p>|</li>|</div>", "\n", value)
    return html.unescape(re.sub(r"<[^>]+>", "", text)).strip()


def text_count(value: str) -> int:
    text = re.sub(r'<div[^>]*data-type="link-card"[^>]*>.*?</div>', "", value, flags=re.S)
    return len(re.sub(r"\s", "", html_text(text)))


def image_count(value: str) -> int:
    return len(re.findall(r"<img\b", value))
