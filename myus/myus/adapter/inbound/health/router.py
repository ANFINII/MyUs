from ninja import Router
from django.http import HttpRequest
from ..common.schema import SuccessOut


class HealthAPI:
    """HealthAPI"""

    router = Router()

    @staticmethod
    @router.get("", response={200: SuccessOut})
    def get(request: HttpRequest):
        return 200, SuccessOut(message="OK")
