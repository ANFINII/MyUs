import pytest
from collections.abc import Callable
from datetime import date
from myus.db.models.user import User, UserProfile, UserMypage, UserCustom, UserNotification, UserPlan
from myus.domain.payment.provider.interface import PaymentInterface
from myus.injectors.container import injector
from myus.utils.enum.i18n import Country
from myus.utils.enum.payment import PaymentProvider
from myus.utils.enum.user import BarColor, PlanName, PlayerColor
from tests.fakes import FakePayment


PASSWORD = "password1234"


@pytest.fixture
def make_user(db: None) -> Callable[[str], User]:
    def make(name: str) -> User:
        user = User.objects.create_user(email=f"{name}@example.com", username=name, nickname=name, password=PASSWORD)
        user.is_active = True
        user.save()
        UserProfile.objects.create(user=user, last_name="last", first_name="first", birthday=date(2000, 1, 1), country=Country.JP)
        UserMypage.objects.create(user=user, bio="", follower_count=0, following_count=0)
        UserCustom.objects.create(user=user, is_advertise=True, bar_color=BarColor.DEFAULT, player_color=PlayerColor.DEFAULT)
        UserNotification.objects.create(user=user, is_video=False, is_audio=False, is_blog=False, is_comic=False, is_picture=False, is_chat=False, is_follow=True, is_reply=True, is_like=True, is_views=True)
        UserPlan.objects.create(user=user, plan=PlanName.FREE, is_paid=False)
        saved_user: User = User.objects.get(id=user.id)
        return saved_user

    return make


@pytest.fixture
def fake_payment(monkeypatch: pytest.MonkeyPatch) -> FakePayment:
    fake = FakePayment()
    providers: dict[PaymentProvider, PaymentInterface] = {PaymentProvider.STRIPE: fake}
    binding = injector.binder.create_binding(dict[PaymentProvider, PaymentInterface], to=providers)
    monkeypatch.setitem(injector.binder._bindings, dict[PaymentProvider, PaymentInterface], binding)
    return fake
