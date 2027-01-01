import json
import sys
from email import message_from_bytes, policy
from pathlib import Path


SEPARATOR = b"-" * 79 + b"\n"


def read_mails(directory: Path, to: str) -> list[dict[str, str]]:
    mails: list[dict[str, str]] = []
    for path in sorted(directory.glob("*.log"), key=lambda p: p.stat().st_mtime_ns):
        for raw in filter(bytes.strip, path.read_bytes().split(SEPARATOR)):
            message = message_from_bytes(raw, policy=policy.default)
            body = message.get_body(("html", "plain"))
            if message["To"] == to and body is not None:
                mails.append({"from": str(message["From"]), "subject": str(message["Subject"]), "body": body.get_content()})
    return mails


if __name__ == "__main__":
    sys.stdout.write(json.dumps(read_mails(Path(sys.argv[1]), sys.argv[2]), ensure_ascii=False))
