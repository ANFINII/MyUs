import json
import logging
import re
import sentry_sdk
from django.core.exceptions import DisallowedHost
from typing import Any
from sentry_sdk.integrations.logging import LoggingIntegration, ignore_logger


TRACEBACK_FRAME = re.compile(r'File "([^"]+)", line (\d+), in (\S+)')


def fingerprint(payload: dict[str, Any]) -> list[str]:
    exception = str(payload.get("exception", "")).split(":")[0]
    frames = TRACEBACK_FRAME.findall(str(payload.get("traceback", "")))
    frame = ":".join(frames[-1]) if frames else ""
    return [str(payload.get("file", "")), str(payload.get("func", "")), str(payload.get("message", "")), exception, frame]


def before_send(event: Any, hint: dict[str, Any]) -> Any:
    record = hint.get("log_record")
    if not isinstance(record, logging.LogRecord):
        return event

    try:
        payload = json.loads(record.getMessage())
    except ValueError:
        return event
    if not isinstance(payload, dict):
        return event

    message = str(payload.get("message", ""))
    exception = str(payload.get("exception", ""))
    event["fingerprint"] = fingerprint(payload)
    event["logentry"] = {"message": f"{message}: {exception}" if exception else message, "params": []}
    event["extra"] = {**event.get("extra", {}), **payload}
    return event


def init_sentry(dsn: str) -> None:
    if not dsn:
        return

    ignore_logger("django.security.DisallowedHost")
    sentry_sdk.init(
        dsn=dsn,
        environment="prod",
        integrations=[LoggingIntegration(level=None, event_level=logging.ERROR)],
        data_collection={"user_info": False, "http_bodies": [], "stack_frame_variables": False},
        before_send=before_send,
        ignore_errors=[DisallowedHost],
    )
