from typing import Any
from django.apps import apps
from django.core.management.base import BaseCommand, CommandError
from django.db import connection


class Command(BaseCommand):
    help = "DB のテーブルがモデルと合っているかを見る。読み書きが失敗するずれがあれば、終了コード 1 で終わる"

    def handle(self, *args: Any, **options: Any) -> None:
        errors: list[str] = []
        with connection.cursor() as cursor:
            tables = set(connection.introspection.table_names(cursor))
            for model in apps.get_models(include_auto_created=True):
                if model._meta.proxy or not model._meta.managed:
                    continue

                table = model._meta.db_table
                if table not in tables:
                    errors.append(f"{table}: テーブルが無い")
                    continue

                fields = {field.column: field for field in model._meta.local_concrete_fields}
                columns = {column.name: column for column in connection.introspection.get_table_description(cursor, table)}
                for name, field in fields.items():
                    if name not in columns:
                        errors.append(f"{table}.{name}: 列が無い")
                    elif field.null and not columns[name].null_ok:
                        errors.append(f"{table}.{name}: モデルは NULL を許すが、列は許さない")

                for name, column in columns.items():
                    if name not in fields and not column.null_ok and column.default is None:
                        errors.append(f"{table}.{name}: モデルに無い列が値を必須にしている。NULL を許してからデプロイする")

        if len(errors) > 0:
            raise CommandError("DB のテーブルがモデルと合っていない\n" + "\n".join(errors))

        self.stdout.write(self.style.SUCCESS("DB のテーブルはモデルと合っている"))
