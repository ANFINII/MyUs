from typing import Any
from django.core.management.base import BaseCommand, CommandError
from myus.usecase.user.core import shrink_avatars


class Command(BaseCommand):
    help = "ユーザーとチャンネルのアイコンを 360×360 を覆う大きさに縮め、撮った場所などの情報を消す。元の画像は上書きする"

    def handle(self, *args: Any, **options: Any) -> None:
        ret = shrink_avatars()
        if ret.is_err:
            raise CommandError(ret.err_value.message)

        self.stdout.write(self.style.SUCCESS(f"Shrunk {ret.ok_value}"))
