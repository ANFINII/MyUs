from ninja import Router
from django.http import HttpRequest
from myus.usecase.media.metadata.category.core import get_categories
from myus.utils.common.logger import log
from myus.utils.enum.error import ErrorType
from .schema import CategoryOut
from ....common.schema import ErrorOut


class CategoryAPI:
    """CategoryAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: list[CategoryOut], 500: ErrorOut})
    def list(request: HttpRequest):
        log.info("request")

        categories_ret = get_categories()
        if categories_ret.is_err:
            return 500, ErrorOut(type=ErrorType.INTERNAL, message="Internal Server Error")

        categories = categories_ret.ok_value
        return 200, [CategoryOut(ulid=c.ulid, jp_name=c.jp_name, en_name=c.en_name) for c in categories]
