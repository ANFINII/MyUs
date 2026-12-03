from myus.utils.enum.i18n import Currency, Locale


def included_tax(amount: int, rate: int) -> int:
    tax = abs(amount) * rate // (100 + rate)
    return tax if amount >= 0 else -tax


def price_text(amount: int, currency: Currency, locale: Locale) -> str:
    if currency == Currency.JPY:
        return f"{amount:,}円" if locale == Locale.JA else f"¥{amount:,}"
    return f"{amount / 100:,.2f} {currency.value}"
