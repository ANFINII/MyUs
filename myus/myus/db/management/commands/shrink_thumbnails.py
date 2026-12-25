from typing import Any
from django.core.management.base import BaseCommand, CommandError
from myus.usecase.media.core import shrink_thumbnails


class Command(BaseCommand):
    help = "作品のサムネイルを長い辺 1280 に縮め、撮った場所などの情報を消す。元の画像は上書きする"

    def handle(self, *args: Any, **options: Any) -> None:
        ret = shrink_thumbnails()
        if ret.is_err:
            raise CommandError(ret.err_value.message)

        self.stdout.write(self.style.SUCCESS(f"Shrunk {ret.ok_value}"))
