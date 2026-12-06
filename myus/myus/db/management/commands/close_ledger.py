from typing import Any
from django.core.management.base import BaseCommand, CommandParser
from myus.usecase.payment.ledger.core import close_ledger
from myus.utils.common.logger import log
from myus.utils.enum.payment import PaymentProvider


class Command(BaseCommand):
    help = "決済会社の会計年度の帳簿を閉じる。閉じた年度には記帳できない"

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("--provider", required=True, choices=[p.value for p in PaymentProvider], help="決済会社")
        parser.add_argument("--year", type=int, required=True, help="会計年度（例: 2026）")
        parser.add_argument("--confirm", action="store_true", help="帳簿を閉じることに同意する")

    def handle(self, *args: Any, **options: Any) -> None:
        provider = PaymentProvider(options["provider"])
        fiscal_year = options["year"]
        if not options["confirm"]:
            self.stdout.write(self.style.WARNING(f"{provider.value} の {fiscal_year} 年度の帳簿を閉じます。閉じると記帳できません。実行するには --confirm を付けてください"))
            return

        ret = close_ledger(provider, fiscal_year)
        if ret.is_err:
            log.error("command failed", error=ret.err_value.message)
            self.stderr.write(self.style.ERROR("帳簿を閉じられませんでした"))
            return

        self.stdout.write(self.style.SUCCESS(f"Closed {provider.value} {fiscal_year}"))
