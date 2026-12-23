from typing import Any
import time
from django.core.management.base import BaseCommand, CommandParser
from myus.usecase.auth.core import cancel_banned_contracts
from myus.utils.common.logger import log


class Command(BaseCommand):
    help = "垢バンした人の料金プランと加入中のメンバーシップ、その人のチャンネルのメンバーの契約を、期間の終わりで解約する。--once が無ければ繰り返す（worker）"

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("--interval", type=int, default=43200, help="繰り返すときの間隔（秒）")
        parser.add_argument("--once", action="store_true", help="1回だけ処理して終わる")

    def handle(self, *args: Any, **options: Any) -> None:
        while True:
            ret = cancel_banned_contracts()
            if ret.is_err:
                log.error("command failed", error=ret.err_value.message)
            else:
                count = ret.ok_value
                if count > 0:
                    log.info("canceled", count=count)

            if options["once"]:
                return

            time.sleep(options["interval"])
