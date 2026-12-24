import hashlib
import mimetypes
import re
from pathlib import Path
from django.conf import settings
from django.core import signing
from django.core.files.storage import storages
from django.http import FileResponse, HttpRequest, HttpResponse, HttpResponseBase
from django.views.decorators.csrf import csrf_exempt
from config.storages import PRIVATE_URL_SALT
from myus.utils.constants.upload import UPLOAD_URL_EXPIRE
from myus.utils.functions.file import UPLOAD_PART_SALT, multipart_dir


UPLOAD_CHUNK_SIZE = 1024 * 1024


def serve_media(request: HttpRequest, path: str) -> HttpResponseBase:
    """Range対応のメディアファイル配信"""

    file_path = Path(settings.MEDIA_ROOT) / path
    if not file_path.resolve().is_relative_to(Path(settings.MEDIA_ROOT).resolve()):
        return HttpResponse(status=403)

    if not file_path.exists():
        return HttpResponse(status=404)

    return range_response(request, file_path)


def range_response(request: HttpRequest, file_path: Path) -> HttpResponseBase:
    """Range に対応してファイルを返す"""

    file_size = file_path.stat().st_size
    content_type = mimetypes.guess_type(str(file_path))[0] or "application/octet-stream"

    range_header = request.META.get("HTTP_RANGE")
    if range_header is not None:
        parsed = _parse_range(range_header, file_size)
        if parsed is not None:
            start, end = parsed
            if start > end:
                unsatisfiable = HttpResponse(status=416)
                unsatisfiable["Content-Range"] = f"bytes */{file_size}"
                return unsatisfiable

            length = end - start + 1

            with open(file_path, "rb") as f:
                f.seek(start)
                data = f.read(length)

            response = HttpResponse(data, status=206, content_type=content_type)
            response["Content-Range"] = f"bytes {start}-{end}/{file_size}"
            response["Content-Length"] = length
            response["Accept-Ranges"] = "bytes"
            return response

    file_response = FileResponse(open(file_path, "rb"), content_type=content_type)
    file_response["Accept-Ranges"] = "bytes"
    file_response["Content-Length"] = file_size
    return file_response


def serve_private(request: HttpRequest, token: str) -> HttpResponseBase:
    """署名付きURLの非公開ファイル配信"""

    try:
        name = signing.loads(token, salt=PRIVATE_URL_SALT, max_age=settings.PRIVATE_URL_EXPIRE)
    except signing.BadSignature:
        return HttpResponse(status=403)

    storage = storages["private"]
    if not storage.exists(name):
        return HttpResponse(status=404)

    if "HTTP_RANGE" in request.META:
        return range_response(request, Path(storage.path(name)))

    return FileResponse(storage.open(name, "rb"), as_attachment=True, filename=Path(name).name)


@csrf_exempt
def upload_part(request: HttpRequest, token: str) -> HttpResponseBase:
    """署名付きURLで分割のアップロードの1つを受け取る"""

    if request.method != "PUT":
        return HttpResponse(status=405)

    try:
        upload_id, part_number = signing.loads(token, salt=UPLOAD_PART_SALT, max_age=UPLOAD_URL_EXPIRE)
    except signing.BadSignature:
        return HttpResponse(status=403)

    part_dir = multipart_dir(upload_id)
    if not part_dir.is_dir():
        return HttpResponse(status=404)

    digest = hashlib.md5(usedforsecurity=False)
    with (part_dir / str(part_number)).open("wb") as f:
        while chunk := request.read(UPLOAD_CHUNK_SIZE):
            f.write(chunk)
            digest.update(chunk)

    response = HttpResponse(status=200)
    response["ETag"] = f'"{digest.hexdigest()}"'
    return response


def _parse_range(header: str, file_size: int) -> tuple[int, int] | None:
    """Range headerをパースして(start, end)を返す"""

    match = re.match(r"bytes=(\d+)-(\d*)", header)
    if match is None:
        return None

    start = int(match.group(1))
    end = int(match.group(2)) if match.group(2) else file_size - 1
    return start, min(end, file_size - 1)
