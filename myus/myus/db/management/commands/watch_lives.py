from collections.abc import Callable
from typing import Any
import threading
import time
from django.core.management.base import BaseCommand, CommandParser
from django.db import close_old_connections
from myus.usecase.live.core import archive_lives, watch_lives
from myus.utils.common.logger import log


class Command(BaseCommand):
    help = "ライブの開始と終了を調べ、上限を超えた配信を止め、録画をアーカイブにする。--once が無ければ繰り返す（live）"

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("--interval", type=int, default=30, help="繰り返すときの間隔（秒）")
        parser.add_argument("--once", action="store_true", help="1回だけ処理して終わる")

    def handle(self, *args: Any, **options: Any) -> None:
        if options["once"]:
            self.watch()
            self.archive()
            return

        threading.Thread(target=self.repeat, args=(self.archive, options["interval"]), daemon=True).start()
        self.repeat(self.watch, options["interval"])

    def repeat(self, task: Callable[[], None], interval: int) -> None:
        while True:
            close_old_connections()
            task()
            time.sleep(interval)

    def watch(self) -> None:
        ret = watch_lives()
        if ret.is_err:
            log.error("command failed", error=ret.err_value.message)

    def archive(self) -> None:
        ret = archive_lives()
        if ret.is_err:
            log.error("command failed", error=ret.err_value.message)
