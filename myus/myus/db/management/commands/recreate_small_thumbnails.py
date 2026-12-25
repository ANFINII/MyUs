from typing import Any
from django.core.management.base import BaseCommand, CommandError
from myus.usecase.media.core import recreate_small_thumbnails
from myus.usecase.quip.core import recreate_small_quip_images


class Command(BaseCommand):
    help = "作品と Quip の一覧用の小さい画像を、今の大きさと画質で作り直す。元の画像は変えない"

    def handle(self, *args: Any, **options: Any) -> None:
        ret = recreate_small_thumbnails()
        if ret.is_err:
            raise CommandError(ret.err_value.message)

        quip_ret = recreate_small_quip_images()
        if quip_ret.is_err:
            raise CommandError(quip_ret.err_value.message)

        self.stdout.write(self.style.SUCCESS(f"Recreated media={ret.ok_value} quip={quip_ret.ok_value}"))
