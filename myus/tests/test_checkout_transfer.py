from myus.adapter.outbound.payment.stripe._convert import convert_payment_params
from myus.domain.payment.data import MoneyData
from myus.domain.payment.provider.data import CheckoutData, CustomerData, MarketplaceData, RedirectUrlsData
from myus.utils.enum.i18n import Currency, Locale
from myus.utils.enum.payment import PaymentType


def checkout_data(payment_type: PaymentType, amount: int, marketplace: MarketplaceData) -> CheckoutData:
    return CheckoutData(
        group="product",
        product_code="product",
        price_ulid="price",
        price_external_id="",
        description="",
        price=MoneyData(amount=amount, currency=Currency.JPY),
        payment_type=payment_type,
        locale=Locale.JA,
        customer=CustomerData(user_ulid="user", email="alice@example.com"),
        redirect=RedirectUrlsData(success_url="", cancel_url=""),
        marketplace=marketplace,
    )


def test_one_time_transfers_amount_without_fee() -> None:
    marketplace = MarketplaceData(seller_id="acct_1", fee_rate=15)

    params = convert_payment_params(checkout_data(PaymentType.ONE_TIME, 330, marketplace))

    assert params["payment_intent_data"].get("transfer_data") == {"destination": "acct_1", "amount": 280}
    assert params["payment_intent_data"].get("capture_method") == "automatic"


def test_subscription_transfers_percent_without_fee() -> None:
    marketplace = MarketplaceData(seller_id="acct_1", fee_rate=15)

    params = convert_payment_params(checkout_data(PaymentType.SUBSCRIPTION, 330, marketplace))

    assert params["subscription_data"].get("transfer_data") == {"destination": "acct_1", "amount_percent": 84.85}


def test_own_sale_is_not_transferred() -> None:
    marketplace = MarketplaceData(seller_id="", fee_rate=0)

    params = convert_payment_params(checkout_data(PaymentType.ONE_TIME, 300, marketplace))

    assert "transfer_data" not in params["payment_intent_data"]
