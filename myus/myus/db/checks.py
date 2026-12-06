import re
from typing import Any
from django.apps import apps
from django.core.checks import CheckMessage, Error
from django.db import models

SNAKE = re.compile(r"^[a-z][a-z0-9]*(_[a-z0-9]+)*$")
INDEX_NAME_MAX = 30


def snake(name: str) -> str:
    return re.sub(r"(?<!^)(?=[A-Z])", "_", name).lower()


def check_model(model: type[models.Model]) -> list[CheckMessage]:
    name = model.__name__
    table = model._meta.db_table
    errors: list[CheckMessage] = []

    def error(id: str, message: str) -> None:
        errors.append(Error(f"{name}: {message}", obj=model, id=f"myus.{id}"))

    if table != snake(name):
        error("E001", f"db_table は {snake(name)} にする（今: {table}）")
    if not re.fullmatch(rf"\d{{2}} {name}", str(model._meta.verbose_name_plural)):
        error("E002", f'verbose_name_plural は "番号 {name}" にする')

    for field in model._meta.local_fields:
        field_name = field.name
        if not SNAKE.fullmatch(field_name):
            error("E003", f"{field_name} はスネークケースにする")
        if field_name.startswith(f"{table}_"):
            error("E004", f"{field_name} の頭にテーブル名を付けない")
        if isinstance(field, models.BooleanField) and not field_name.startswith(("is_", "has_", "can_")):
            error("E005", f"{field_name} は is_・has_・can_ で始める")
        if isinstance(field, models.DateTimeField) and not field_name.endswith("_at"):
            error("E006", f"{field_name} は _at で終える")
        if type(field) is models.DateField and not field_name.endswith("_on"):
            error("E007", f"{field_name} は _on で終える")

    short_table = table.replace("ledger_entry", "ledger").replace("transaction", "tx")
    for index in model._meta.indexes:
        index_name = index.name or ""
        if not index_name.startswith((f"ix_{table}", f"ix_{short_table}")) or len(index_name) > INDEX_NAME_MAX:
            error("E008", f"インデックス {index_name} は ix_{table}… にし、{INDEX_NAME_MAX} 文字までにする")
    for constraint in model._meta.constraints:
        if isinstance(constraint, models.UniqueConstraint) and not constraint.name.startswith(f"uq_{table}"):
            error("E009", f"一意制約 {constraint.name} は uq_{table}… にする")
    return errors


def check_db_naming(app_configs: Any, **kwargs: Any) -> list[CheckMessage]:
    errors: list[CheckMessage] = []
    for model in apps.get_app_config("myus").get_models():
        errors += check_model(model)
    return errors
