import requests
from myus.domain.ai.interface import AiInterface
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result


MODELS_URL = "https://api.openai.com/v1/models"
TIMEOUT_SECONDS = 10


class OpenAiProvider(AiInterface):
    @Result.shield_exception()
    def verify_key(self, api_key: str) -> Result[bool, FatalError]:
        try:
            res = requests.get(MODELS_URL, headers={"Authorization": f"Bearer {api_key}"}, timeout=TIMEOUT_SECONDS)
        except requests.RequestException as e:
            log.error("network error", exc=e)
            return Result.err(FatalError("network error"))

        if res.status_code in (400, 401, 403):
            log.info("invalid key", status=res.status_code)
            return Result.ok(False)

        if not res.ok:
            log.error("api error", status=res.status_code)
            return Result.err(FatalError(f"api error: {res.status_code}"))

        return Result.ok(True)
