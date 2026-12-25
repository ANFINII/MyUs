from typing import Any
from django.core.management.base import BaseCommand, CommandError
from myus.usecase.media.core import recreate_small_thumbnails


class Command(BaseCommand):
    help = "作品の一覧用の小さいサムネイルを、今の大きさと画質で作り直す。元の画像は変えない"

    def handle(self, *args: Any, **options: Any) -> None:
        ret = recreate_small_thumbnails()
        if ret.is_err:
            raise CommandError(ret.err_value.message)

        self.stdout.write(self.style.SUCCESS(f"Recreated {ret.ok_value}"))
