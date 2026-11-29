import requests
from typing import Any
from myus.domain.ai.interface import AiInterface
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.ai import AiProvider
from myus.utils.functions.map import ai_model
from ..common import error_message


MODELS_URL = "https://api.openai.com/v1/models"
CHAT_URL = "https://api.openai.com/v1/chat/completions"
TIMEOUT_SECONDS = 10
GENERATE_TIMEOUT_SECONDS = 60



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

    @Result.shield_exception()
    def generate(self, api_key: str, system: str, prompt: str) -> Result[str, FatalError]:
        body: dict[str, Any] = {"model": ai_model(AiProvider.OPENAI), "messages": [{"role": "system", "content": system}, {"role": "user", "content": prompt}]}
        try:
            res = requests.post(CHAT_URL, headers={"Authorization": f"Bearer {api_key}"}, json=body, timeout=GENERATE_TIMEOUT_SECONDS)
        except requests.RequestException as e:
            log.error("network error", exc=e)
            return Result.err(FatalError("network error"))

        if not res.ok:
            log.error("api error", status=res.status_code, message=error_message(res))
            return Result.err(FatalError(f"api error: {res.status_code}"))

        choices = res.json().get("choices") or []
        text = choices[0].get("message", {}).get("content") or "" if choices else ""
        return Result.ok(text)
