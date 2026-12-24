from typing import Any
import time
from datetime import date
from django.core.management.base import BaseCommand, CommandError, CommandParser
from myus.usecase.payment.ad_share.core import close_ad_shares, get_monthly_ad_shares, transfer_monthly_ad_shares
from myus.utils.common.logger import log


def parse_month(value: str) -> date:
    return date.fromisoformat(f"{value}-01")


class Command(BaseCommand):
    help = "毎月10日から、前の月の広告の売上の分配を締めて投稿者の口座に送る。送れなかった分も送り直す。--once が無ければ繰り返す（worker）"

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("--interval", type=int, default=43200, help="繰り返すときの間隔（秒）")
        parser.add_argument("--once", action="store_true", help="1回だけ処理して終わる")
        parser.add_argument("--month", type=parse_month, help="締め損ねた月を締める（例: 2026-12）")
        parser.add_argument("--dry-run", action="store_true", help="--month の月の名前と額を出すだけで、締めも送金もしない")

    def handle(self, *args: Any, **options: Any) -> None:
        month = options["month"]
        if options["dry_run"]:
            if month is None:
                raise CommandError("--dry-run には --month を付けてください")
            self.show(month)
            return

        if month is not None:
            close_ret = close_ad_shares(month)
            if close_ret.is_err:
                raise CommandError(f"締められませんでした: {close_ret.err_value.message}")

        while True:
            ret = transfer_monthly_ad_shares()
            if ret.is_err:
                log.error("command failed", error=ret.err_value.message)
            else:
                result = ret.ok_value
                if result.transferred_count > 0 or result.waiting_count > 0:
                    log.info("transferred", count=result.transferred_count, waiting_count=result.waiting_count)

            if options["once"] or month is not None:
                return

            time.sleep(options["interval"])

    def show(self, month: date) -> None:
        shares_ret = get_monthly_ad_shares(month)
        if shares_ret.is_err:
            raise CommandError(f"集計できませんでした: {shares_ret.err_value.message}")

        shares = shares_ret.ok_value
        for share in shares:
            self.stdout.write(f"{share.month} {share.author.ulid} {share.author.nickname} 分配 {share.amount}円 繰り越し {share.balance}円 送金 {share.transfer_amount}円")
        self.stdout.write(f"{len(shares)}件・送金の合計 {sum(s.transfer_amount for s in shares)}円")
