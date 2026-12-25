from typing import Any
from django.core.management.base import BaseCommand, CommandError
from myus.usecase.media.core import create_page_thumbnails


class Command(BaseCommand):
    help = "小さい画像が無い漫画のページと販売する画像の分を作る。元の画像は変えず、もう一度流しても作った分は飛ばす"

    def handle(self, *args: Any, **options: Any) -> None:
        ret = create_page_thumbnails()
        if ret.is_err:
            raise CommandError(ret.err_value.message)

        self.stdout.write(self.style.SUCCESS(f"Created {ret.ok_value}"))
