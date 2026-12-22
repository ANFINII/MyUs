import pytest
from collections.abc import Callable
from datetime import date
from myus.db.models.product import Price, Product
from myus.db.models.user import User, UserProfile, UserMypage, UserCustom, UserNotification, UserPlan
from myus.domain.payment.provider.interface import PaymentInterface
from myus.injectors.container import injector
from myus.utils.enum.i18n import Country, Currency
from myus.utils.enum.payment import PaymentProvider, PriceInterval, PriceType, ProductType
from myus.utils.enum.user import AudioBarColor, BarColor, PlanName, PlayerColor
from tests.fakes import FakePayment


PASSWORD = "password1234"


PLAN_PRICES = {PlanName.BASIC: 550, PlanName.STANDARD: 1100, PlanName.PREMIUM: 1650, PlanName.ULTIMATE: 3300}


@pytest.fixture
def plan_products(db: None) -> None:
    for name, amount in PLAN_PRICES.items():
        product = Product.objects.create(type=ProductType.PLAN, name=name)
        Price.objects.create(product=product, type=PriceType.RECURRING, interval=PriceInterval.MONTH, currency=Currency.JPY, amount=amount)


@pytest.fixture
def make_user(plan_products: None) -> Callable[[str], User]:
    def make(name: str) -> User:
        user = User.objects.create_user(email=f"{name}@example.com", username=name, nickname=name, password=PASSWORD)
        user.is_active = True
        user.save()
        UserProfile.objects.create(user=user, last_name="last", first_name="first", born_on=date(2000, 1, 1), country=Country.JP)
        UserMypage.objects.create(user=user, bio="")
        UserCustom.objects.create(user=user, is_ad_shown=True, bar_color=BarColor.BLUE, audio_bar_color=AudioBarColor.AURORA, player_color=PlayerColor.DEFAULT)
        UserNotification.objects.create(user=user)
        UserPlan.objects.create(user=user)
        user = User.objects.get(id=user.id)
        return user

    return make


@pytest.fixture
def fake_payment(monkeypatch: pytest.MonkeyPatch) -> FakePayment:
    fake = FakePayment()
    providers: dict[PaymentProvider, PaymentInterface] = {PaymentProvider.STRIPE: fake}
    binding = injector.binder.create_binding(dict[PaymentProvider, PaymentInterface], to=providers)
    monkeypatch.setitem(injector.binder._bindings, dict[PaymentProvider, PaymentInterface], binding)
    return fake
