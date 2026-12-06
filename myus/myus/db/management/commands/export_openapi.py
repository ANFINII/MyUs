from typing import Any
import json
from pathlib import Path
from django.core.management.base import BaseCommand
from config.env import BASE_DIR
from myus.adapter.inbound.routers import api


OPENAPI_PATH = Path(BASE_DIR).parent / "docs" / "openapi.json"


class Command(BaseCommand):
    help = "API の OpenAPI スキーマを docs/openapi.json に出す。docs/index.html の API の一覧で使う"

    def handle(self, *args: Any, **options: Any) -> None:
        schema = api.get_openapi_schema(path_prefix="/api")
        OPENAPI_PATH.write_text(json.dumps(schema, ensure_ascii=False, indent=2) + "\n")
        self.stdout.write(self.style.SUCCESS(f"Exported {OPENAPI_PATH.name}"))
