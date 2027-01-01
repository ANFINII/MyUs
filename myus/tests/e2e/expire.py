import datetime
import sys
import jwt
from django.conf import settings


def main(token: str) -> None:
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
    payload["exp"] = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(seconds=1)
    sys.stdout.write(jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256"))
