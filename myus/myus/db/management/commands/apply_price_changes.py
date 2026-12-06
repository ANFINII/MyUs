from typing import Any
import time
from django.core.management.base import BaseCommand, CommandParser
from myus.usecase.payment.subscription.core import apply_price_changes
from myus.utils.common.logger import log


class Command(BaseCommand):
    help = "知らせてから30日たった契約（値下げは知らせた後すぐ）の値段を、日割りをせずに新しい値段に差し替える。--once が無ければ繰り返す（worker）"

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("--interval", type=int, default=43200, help="繰り返すときの間隔（秒）")
        parser.add_argument("--once", action="store_true", help="1回だけ処理して終わる")

    def handle(self, *args: Any, **options: Any) -> None:
        while True:
            ret = apply_price_changes()
            if ret.is_err:
                log.error("command failed", error=ret.err_value.message)
            else:
                count = ret.ok_value
                if count > 0:
                    log.info("applied", count=count)

            if options["once"]:
                return

            time.sleep(options["interval"])
