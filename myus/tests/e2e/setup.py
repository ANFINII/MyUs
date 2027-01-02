import os
import shutil
import sys
from pathlib import Path
import django
import MySQLdb
from django.apps import apps
from django.conf import settings
from django.core.management import call_command


DATABASE = "myus_e2e"
PASSWORD = "e2e-Passw0rd!"
LAST_FIXTURE = "20"


def main() -> None:
    os.environ["DJANGO_SETTINGS_MODULE"] = "config.settings.e2e"
    django.setup()

    db = settings.DATABASES["default"]
    if (db["NAME"], db["HOST"], f"{db['PORT']}") != (DATABASE, "127.0.0.1", "3306"):
        sys.exit(f"UI テストの DB ではないので止める: {db['NAME']} {db['HOST']}:{db['PORT']}")

    connection = MySQLdb.connect(host=db["HOST"], port=3306, user=db["USER"], passwd=db["PASSWORD"])
    cursor = connection.cursor()
    cursor.execute(f"drop database if exists {DATABASE}")
    cursor.execute(f"create database {DATABASE} character set utf8mb4")
    connection.close()

    shutil.rmtree(Path(settings.BASE_DIR) / "e2e_files", ignore_errors=True)
    (Path(settings.BASE_DIR) / "e2e_files").mkdir()
    call_command("migrate", verbosity=0)
    fixtures = sorted(str(path) for path in (Path(settings.BASE_DIR) / "fixtures").glob("*.json") if path.name[:2] <= LAST_FIXTURE)
    call_command("loaddata", *fixtures, verbosity=0)

    for user in apps.get_model("myus", "User").objects.all():
        user.set_password(PASSWORD)
        user.save(update_fields=["password"])


if __name__ == "__main__":
    main()
