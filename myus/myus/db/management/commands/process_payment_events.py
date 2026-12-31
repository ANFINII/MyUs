import time
from typing import Any
from django.core.management.base import BaseCommand, CommandParser
from django.db import close_old_connections
from myus.usecase.payment.event.core import process_payment_events
from myus.utils.common.logger import log


ALIVE_LOG_SECONDS = 50


class Command(BaseCommand):
    help = "webhook で受けた PaymentEvent のうち、まだ反映していないものを古い順に反映する。--once が無ければ繰り返す（worker）"

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("--limit", type=int, default=100, help="一度に処理する最大件数")
        parser.add_argument("--interval", type=int, default=10, help="繰り返すときの間隔（秒）")
        parser.add_argument("--once", action="store_true", help="1回だけ処理して終わる")

    def handle(self, *args: Any, **options: Any) -> None:
        logged_at = 0.0
        while True:
            close_old_connections()
            is_alive_log = time.monotonic() - logged_at >= ALIVE_LOG_SECONDS
            if is_alive_log:
                logged_at = time.monotonic()

            ret = process_payment_events(options["limit"], is_alive_log)
            if ret.is_err:
                log.error("command failed", error=ret.err_value.message)
            else:
                count = ret.ok_value
                if count > 0:
                    log.info("processed", count=count)

            if options["once"]:
                return

            time.sleep(options["interval"])
