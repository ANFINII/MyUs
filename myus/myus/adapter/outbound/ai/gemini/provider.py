import time
import requests
from typing import Any
from myus.domain.ai.interface import AiInterface
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.ai import AiProvider
from myus.utils.functions.map import ai_model
from ..common import error_message


MODELS_URL = "https://generativelanguage.googleapis.com/v1beta/models"
TIMEOUT_SECONDS = 10
GENERATE_TIMEOUT_SECONDS = 60
BUSY_STATUS = 503
BUSY_RETRY_COUNT = 2
BUSY_RETRY_SECONDS = 3



class GeminiProvider(AiInterface):
    @Result.shield_exception()
    def verify_key(self, api_key: str) -> Result[bool, FatalError]:
        try:
            res = requests.get(MODELS_URL, headers={"x-goog-api-key": api_key}, timeout=TIMEOUT_SECONDS)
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
        url = f"{MODELS_URL}/{ai_model(AiProvider.GEMINI)}:generateContent"
        body: dict[str, Any] = {"systemInstruction": {"parts": [{"text": system}]}, "contents": [{"role": "user", "parts": [{"text": prompt}]}]}
        retry_count = 0
        while True:
            try:
                res = requests.post(url, headers={"x-goog-api-key": api_key}, json=body, timeout=GENERATE_TIMEOUT_SECONDS)
            except requests.RequestException as e:
                log.error("network error", exc=e)
                return Result.err(FatalError("network error"))

            if res.status_code != BUSY_STATUS or retry_count == BUSY_RETRY_COUNT:
                break

            retry_count += 1
            log.warning("busy retry", retry_count=retry_count)
            time.sleep(BUSY_RETRY_SECONDS)

        if not res.ok:
            log.error("api error", status=res.status_code, message=error_message(res))
            return Result.err(FatalError(f"api error: {res.status_code}"))

        candidates = res.json().get("candidates") or []
        parts = candidates[0].get("content", {}).get("parts", []) if candidates else []
        return Result.ok("".join(p.get("text", "") for p in parts))
