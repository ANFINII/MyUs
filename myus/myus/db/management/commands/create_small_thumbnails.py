from typing import Any
from django.core.management.base import BaseCommand, CommandError
from myus.usecase.media.core import create_small_thumbnails
from myus.usecase.quip.core import create_small_quip_images


class Command(BaseCommand):
    help = "一覧に出す小さい画像が無い作品と Quip の分を作る。元の画像は変えず、もう一度流しても作った分は飛ばす"

    def handle(self, *args: Any, **options: Any) -> None:
        ret = create_small_thumbnails()
        if ret.is_err:
            raise CommandError(ret.err_value.message)

        quip_ret = create_small_quip_images()
        if quip_ret.is_err:
            raise CommandError(quip_ret.err_value.message)

        self.stdout.write(self.style.SUCCESS(f"Created media={ret.ok_value} quip={quip_ret.ok_value}"))
