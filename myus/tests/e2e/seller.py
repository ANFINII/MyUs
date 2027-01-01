import sys
from django.conf import settings
from myus.db.models.payment import PaymentSeller
from myus.db.models.user import UserPlan
from myus.utils.enum.payment import PaymentProvider
from myus.utils.enum.user import PlanName


def main(name: str) -> None:
    if settings.DATABASES["default"]["NAME"] != "myus_e2e":
        sys.exit("UI テストの DB ではないので止める")

    plan = UserPlan.objects.get(user__username=name)
    plan.plan = PlanName.STANDARD
    plan.save()
    PaymentSeller.objects.create(user=plan.user, external_id=f"acct_{name}", provider=PaymentProvider.STRIPE, is_enabled=True)
