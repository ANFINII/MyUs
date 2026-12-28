import json
from collections.abc import Awaitable, Callable
from typing import Any
from asgiref.sync import iscoroutinefunction, markcoroutinefunction
from django.conf import settings
from django.http import HttpRequest, HttpResponse, JsonResponse
from myus.adapter.inbound.common.schema import ErrorOut
from myus.utils.common.logger import log
from myus.utils.enum.error import ErrorType


API_PATH_PREFIX = "/api/"
UNSAFE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}

type GetResponse = Callable[[HttpRequest], Any]


class OriginCheckMiddleware:
    sync_capable = True
    async_capable = True

    def __init__(self, get_response: GetResponse) -> None:
        self.get_response = get_response
        self.is_async = iscoroutinefunction(get_response)
        if self.is_async:
            markcoroutinefunction(self)

    def __call__(self, request: HttpRequest) -> HttpResponse | Awaitable[HttpResponse]:
        if self.is_async:
            return self.__acall__(request)

        error_response = origin_error_response(request)
        if error_response is not None:
            return error_response

        response: HttpResponse = self.get_response(request)
        return response

    async def __acall__(self, request: HttpRequest) -> HttpResponse:
        error_response = origin_error_response(request)
        if error_response is not None:
            return error_response

        response: HttpResponse = await self.get_response(request)
        return response


class ErrorResponseLogMiddleware:
    sync_capable = True
    async_capable = True

    def __init__(self, get_response: GetResponse) -> None:
        self.get_response = get_response
        self.is_async = iscoroutinefunction(get_response)
        if self.is_async:
            markcoroutinefunction(self)

    def __call__(self, request: HttpRequest) -> HttpResponse | Awaitable[HttpResponse]:
        if self.is_async:
            return self.__acall__(request)

        response: HttpResponse = self.get_response(request)
        log_error_response(request, response)
        return response

    async def __acall__(self, request: HttpRequest) -> HttpResponse:
        response: HttpResponse = await self.get_response(request)
        log_error_response(request, response)
        return response


def origin_error_response(request: HttpRequest) -> HttpResponse | None:
    if request.method not in UNSAFE_METHODS or not request.path.startswith(API_PATH_PREFIX):
        return None

    origin = request.headers.get("Origin")
    if origin is None or origin in settings.CSRF_TRUSTED_ORIGINS:
        return None

    log.warning("Untrusted origin", path=request.path, origin=origin)
    error = ErrorOut(type=ErrorType.FORBIDDEN, message="Forbidden")
    return JsonResponse(error.model_dump(mode="json"), status=400)


def log_error_response(request: HttpRequest, response: HttpResponse) -> None:
    if response.status_code < 400 or not request.path.startswith(API_PATH_PREFIX):
        return

    error_type = response_error_type(response)
    if response.status_code >= 500:
        log.error("API error response", method=request.method, path=request.path, status=response.status_code, type=error_type)
    else:
        log.warning("API error response", method=request.method, path=request.path, status=response.status_code, type=error_type)


def response_error_type(response: HttpResponse) -> str:
    if response.streaming or not response.get("Content-Type", "").startswith("application/json"):
        return ""

    try:
        body = json.loads(response.content)
    except ValueError:
        return ""

    if not isinstance(body, dict):
        return ""

    error_type = body.get("type")
    return error_type if isinstance(error_type, str) else ""
