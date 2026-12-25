from typing import Any
from django.core.management.base import BaseCommand, CommandError
from myus.usecase.media.main.comic.core import strip_comic_pages


class Command(BaseCommand):
    help = "保存済みの漫画のページから、撮った場所などの情報を消す。画素は変えずに上書きする"

    def handle(self, *args: Any, **options: Any) -> None:
        ret = strip_comic_pages()
        if ret.is_err:
            raise CommandError(ret.err_value.message)

        self.stdout.write(self.style.SUCCESS(f"Stripped {ret.ok_value}"))
