from typing import Any
from datetime import date
from django.core.management.base import BaseCommand, CommandError, CommandParser
from myus.usecase.payment.ad_share.core import close_ad_shares, get_ad_shares, transfer_ad_shares


def parse_month(value: str) -> date:
    return date.fromisoformat(f"{value}-01")


class Command(BaseCommand):
    help = "全体広告の売上の分配を月ごとに締め、投稿者の口座に送る。送れなかった前の月の分も、もう一度送る"

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("--month", type=parse_month, required=True, help="締める月（例: 2026-12）")
        parser.add_argument("--confirm", action="store_true", help="月を締めて送ることに同意する")

    def handle(self, *args: Any, **options: Any) -> None:
        month = options["month"]
        shares_ret = get_ad_shares(month)
        if shares_ret.is_err:
            raise CommandError(f"集計できませんでした: {shares_ret.err_value.message}")

        shares = shares_ret.ok_value
        for share in shares:
            self.stdout.write(f"{share.month} {share.author.ulid} {share.author.nickname} 分配 {share.amount}円 繰り越し {share.balance}円 送金 {share.transfer_amount}円")
        self.stdout.write(f"{len(shares)}件・送金の合計 {sum(s.transfer_amount for s in shares)}円")

        if not options["confirm"]:
            self.stdout.write(self.style.WARNING("まだ何も送っていません。締めて送るには --confirm を付けてください"))
            return

        close_ret = close_ad_shares(month)
        if close_ret.is_err:
            raise CommandError(f"締められませんでした: {close_ret.err_value.message}")

        transfer_ret = transfer_ad_shares()
        if transfer_ret.is_err:
            raise CommandError(f"送れませんでした: {transfer_ret.err_value.message}")

        result = transfer_ret.ok_value
        if result.waiting_count > 0:
            raise CommandError(f"{result.transferred_count}件を送り、{result.waiting_count}件は送れませんでした。原因を直し、次の日にもう一度流してください")

        self.stdout.write(self.style.SUCCESS(f"{result.transferred_count}件を送りました"))
