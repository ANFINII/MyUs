import json
import re
from typing import Any, cast
from urllib.parse import urlparse
import requests


AI_HOSTS = {"generativelanguage.googleapis.com", "api.openai.com", "api.anthropic.com"}
GEMINI_HOST = "generativelanguage.googleapis.com"
VALID_KEY_PREFIX = "e2e-ok-"


def response(status: int, body: dict[str, Any]) -> requests.Response:
    res = requests.Response()
    res.status_code = status
    res._content = json.dumps(body, ensure_ascii=False).encode()
    return res


def answer(prompt: str) -> str:
    if "<chat>" in prompt:
        return f"テストの返答です。{prompt.rsplit('質問: ', 1)[1]}"

    blog = prompt.split("<blog>\n", 1)[1].split("\n</blog>", 1)[0]
    if "<palette>" in prompt:
        color = prompt.split("<palette>\n", 1)[1].split("\n", 1)[0]
        html = re.sub(r"<p>(.*?)</p>", rf'<p><span style="color: {color}">\1</span></p>', blog, count=1)
        return json.dumps({"html": html, "changes": ["文字に色を付けました"]}, ensure_ascii=False)

    if "<kinds>" in prompt:
        html = re.sub(r"<p>(.*?)</p>", r"<h2>\1</h2>", blog, count=1)
        return json.dumps({"html": html, "changes": ["見出しを付けました"]}, ensure_ascii=False)

    edit = {"kind": "Typo", "before": "こんにちわ", "after": "こんにちは", "reason": "表記の誤りです"}
    return json.dumps({"edits": [edit]}, ensure_ascii=False)


def install() -> None:
    real_get, real_post = requests.get, requests.post

    def fake_get(url: str, *args: Any, **kwargs: Any) -> requests.Response:
        host = urlparse(url).hostname
        if host not in AI_HOSTS:
            return real_get(url, *args, **kwargs)

        if host != GEMINI_HOST:
            raise requests.RequestException("blocked in e2e")

        is_valid = kwargs["headers"]["x-goog-api-key"].startswith(VALID_KEY_PREFIX)
        return response(200 if is_valid else 400, {})

    def fake_post(url: str, *args: Any, **kwargs: Any) -> requests.Response:
        host = urlparse(url).hostname
        if host not in AI_HOSTS:
            return real_post(url, *args, **kwargs)

        if host != GEMINI_HOST:
            raise requests.RequestException("blocked in e2e")

        prompt = kwargs["json"]["contents"][0]["parts"][0]["text"]
        return response(200, {"candidates": [{"content": {"parts": [{"text": answer(prompt)}]}}]})

    requests.get, requests.post = cast(Any, fake_get), cast(Any, fake_post)
