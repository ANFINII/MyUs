from django.apps import AppConfig
from django.core.checks import register
from myus.db.checks import check_db_naming


class MyusConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "myus.db"
    label = "myus"
    verbose_name = "myus"

    def ready(self) -> None:
        register(check_db_naming, "myus_db")
