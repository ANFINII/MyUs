from typing import Any
from django.core.management.base import BaseCommand, CommandError
from myus.usecase.advertise.core import shrink_advertises
from myus.usecase.user.core import shrink_banners


class Command(BaseCommand):
    help = "バナーと広告の画像を縮め、撮った場所などの情報を消す。元の画像は上書きする"

    def handle(self, *args: Any, **options: Any) -> None:
        for name, shrink in (("banners", shrink_banners), ("advertises", shrink_advertises)):
            ret = shrink()
            if ret.is_err:
                raise CommandError(ret.err_value.message)

            self.stdout.write(self.style.SUCCESS(f"Shrunk {name}={ret.ok_value}"))
