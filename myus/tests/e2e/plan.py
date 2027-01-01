import sys
from django.conf import settings
from myus.db.models.user import UserAi, UserPlan
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.user import PlanName


def check_database() -> None:
    if settings.DATABASES["default"]["NAME"] != "myus_e2e":
        sys.exit("UI テストの DB ではないので止める")


def set_plan(username: str, plan: str) -> None:
    check_database()
    UserPlan.objects.filter(user__username=username).update(plan=PlanName(plan))


def connect_ai(username: str) -> None:
    check_database()
    plan = UserPlan.objects.get(user__username=username)
    UserAi.objects.create(user=plan.user, provider=AiProvider.GEMINI, encrypted_key="e2e", key_suffix="e2e0")
