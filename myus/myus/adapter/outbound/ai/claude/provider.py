import anthropic
from myus.domain.ai.interface import AiInterface
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.ai import AiProvider
from myus.utils.functions.map import ai_model


MAX_TOKENS = 16000
TIMEOUT_SECONDS = 60


class ClaudeProvider(AiInterface):
    @Result.shield_exception()
    def verify_key(self, api_key: str) -> Result[bool, FatalError]:
        client = anthropic.Anthropic(api_key=api_key, timeout=TIMEOUT_SECONDS)
        try:
            client.models.list(limit=1)
        except (anthropic.AuthenticationError, anthropic.PermissionDeniedError) as e:
            log.info("invalid key", status=e.status_code)
            return Result.ok(False)
        except anthropic.APIConnectionError as e:
            log.error("network error", exc=e)
            return Result.err(FatalError("network error"))
        except anthropic.APIStatusError as e:
            log.error("api error", status=e.status_code)
            return Result.err(FatalError(f"api error: {e.status_code}"))

        return Result.ok(True)

    @Result.shield_exception()
    def generate(self, api_key: str, system: str, prompt: str) -> Result[str, FatalError]:
        client = anthropic.Anthropic(api_key=api_key, timeout=TIMEOUT_SECONDS)
        try:
            response = client.beta.messages.create(
                model=ai_model(AiProvider.CLAUDE),
                max_tokens=MAX_TOKENS,
                betas=["server-side-fallback-2026-07-01"],
                fallbacks="default",
                output_config={"effort": "low"},
                system=system,
                messages=[{"role": "user", "content": prompt}],
            )
        except anthropic.APIConnectionError as e:
            log.error("network error", exc=e)
            return Result.err(FatalError("network error"))
        except anthropic.APIStatusError as e:
            log.error("api error", status=e.status_code, message=e.message[:200])
            return Result.err(FatalError(f"api error: {e.status_code}"))

        if response.stop_reason == "refusal":
            log.info("refusal")
            return Result.err(FatalError("refusal"))

        text = "".join(b.text for b in response.content if b.type == "text")
        return Result.ok(text)
