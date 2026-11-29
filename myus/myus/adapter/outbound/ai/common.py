import requests


def error_message(res: requests.Response) -> str:
    try:
        error = res.json().get("error", {})
    except ValueError:
        return res.text[:200]
    return str(error.get("message", ""))[:200] if isinstance(error, dict) else str(error)[:200]
