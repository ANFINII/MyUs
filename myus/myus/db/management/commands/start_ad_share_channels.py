from typing import Any
import time
from django.core.management.base import BaseCommand, CommandParser
from myus.usecase.payment.ad_share.core import start_ad_share_channels
from myus.utils.common.logger import log


class Command(BaseCommand):
    help = "口座がある人の、登録者数と閲覧数の条件を満たしたチャンネルで、広告の売上の分配を始める。--once が無ければ繰り返す（worker）"

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("--interval", type=int, default=43200, help="繰り返すときの間隔（秒）")
        parser.add_argument("--once", action="store_true", help="1回だけ処理して終わる")

    def handle(self, *args: Any, **options: Any) -> None:
        while True:
            ret = start_ad_share_channels()
            if ret.is_err:
                log.error("command failed", error=ret.err_value.message)
            else:
                count = ret.ok_value
                if count > 0:
                    log.info("started", count=count)

            if options["once"]:
                return

            time.sleep(options["interval"])
