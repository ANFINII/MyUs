import time
import uuid
from collections.abc import Callable
from django.core.cache import cache
from ..common.result import AnyError, Result


LOCK_SECONDS = 10
LOCK_WAIT_SECONDS = 5
LOCK_RETRY_SECONDS = 0.05


def lock_result[T, E: AnyError](name: str, callback: Callable[[], Result[T, E]]) -> Result[T, E]:
    key = f"lock:{name}"
    owner = uuid.uuid4().hex
    deadline = time.monotonic() + LOCK_WAIT_SECONDS
    while not cache.add(key, owner, LOCK_SECONDS):
        if time.monotonic() >= deadline:
            raise TimeoutError(f"lock timeout: {name}")
        time.sleep(LOCK_RETRY_SECONDS)

    try:
        return callback()
    finally:
        if cache.get(key) == owner:
            cache.delete(key)
