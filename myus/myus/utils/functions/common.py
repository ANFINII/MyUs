import base64
import hashlib
import hmac
import html
import ipaddress
import posixpath
import re
import time
from django_ulid.models import ulid
from django.conf import settings
from django.core.exceptions import SuspiciousOperation
from django.http import HttpRequest
from django.utils.html import strip_tags
from .map import locale_path
from ..constants.upload import MEDIA_TOKEN_PATHS, MEDIA_TOKEN_STEP_SECONDS
from ..enum.i18n import Locale


IPV6_GROUP_PREFIX = 64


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


def ip_group(address: str) -> str:
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return address
    if ip.version == 4:
        return address
    return str(ipaddress.ip_network(f"{address}/{IPV6_GROUP_PREFIX}", strict=False).network_address)


def get_client_ip(request: HttpRequest) -> str:
    remote_addr = str(request.META.get("REMOTE_ADDR", ""))
    forwarded_for = str(request.META.get("HTTP_X_FORWARDED_FOR", ""))
    num_proxies = settings.NINJA_NUM_PROXIES
    if num_proxies == 0 or not forwarded_for:
        return remote_addr

    addrs = [addr.strip() for addr in forwarded_for.split(",")]
    return ip_group(addrs[-min(num_proxies, len(addrs))])


def get_mention_ulids(html: str) -> list[str]:
    tags = [t for t in re.findall(r"<span[^<>]*>", html) if 'data-type="mention"' in t]
    ulids = [m.group(1) for t in tags if (m := re.search(r'data-id="([0-9A-Z]{26})"', t))]
    return list(dict.fromkeys(ulids))


def remove_divs(html: str, attribute: str) -> str:
    texts: list[str] = []
    start = 0
    for m in re.finditer(r"<div[^<>]*>", html):
        if m.start() < start or attribute not in m.group():
            continue

        end = html.find("</div>", m.end())
        if end == -1:
            break

        texts.append(html[start:m.start()])
        start = end + len("</div>")
    return "".join(texts) + html[start:]


def remove_ai_heads(html: str) -> str:
    return remove_divs(html, "data-ai-head")


def plain_text(html: str) -> str:
    try:
        return strip_tags(html)
    except SuspiciousOperation:
        return ""


def html_text(value: str) -> str:
    text = re.sub(r"<br\s*/?>|</p>|</li>|</div>", "\n", value)
    return html.unescape(re.sub(r"<[^<>]+>", "", text)).strip()


def text_count(value: str) -> int:
    text = remove_divs(value, 'data-type="link-card"')
    return len(re.sub(r"\s", "", html_text(text)))


def image_count(value: str) -> int:
    return len(re.findall(r"<img\b", value))
