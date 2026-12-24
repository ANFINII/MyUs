from typing import Any
from django.core.management.base import BaseCommand, CommandError
from myus.usecase.media.core import create_small_thumbnails


class Command(BaseCommand):
    help = "一覧に出す小さいサムネイルが無い作品の分を作る。元の画像は変えず、もう一度流しても作った分は飛ばす"

    def handle(self, *args: Any, **options: Any) -> None:
        ret = create_small_thumbnails()
        if ret.is_err:
            raise CommandError(ret.err_value.message)

        self.stdout.write(self.style.SUCCESS(f"Created {ret.ok_value}"))
