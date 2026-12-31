import pytest
from collections.abc import Callable
from dataclasses import replace
from myus.db.models.user import User, UserAi, UserPlan
from myus.domain.user.data import UserCustomAiData
from myus.usecase.user.convert import save_user_setting_data
from myus.usecase.user.core import get_user_data
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.user import PlanName


@pytest.mark.django_db
def test_setting_save_keeps_plan_and_password(make_user: Callable[[str], User]) -> None:
    user = make_user("alice")
    UserPlan.objects.filter(user=user).update(plan=PlanName.PREMIUM, is_paid=True)
    data_ret = get_user_data(user.id)
    assert data_ret.is_ok, data_ret
    data = data_ret.ok_value
    assert data is not None

    UserPlan.objects.filter(user=user).update(plan=PlanName.FREE, is_paid=False)
    user.set_password("changed1234")
    user.is_active = False
    user.save()

    custom = replace(data.custom, ai_provider=AiProvider.CLAUDE, ais=[UserCustomAiData(provider=AiProvider.CLAUDE, encrypted_key="key", key_suffix="abcd")])
    save_ret = save_user_setting_data(replace(data, user=replace(data.user, nickname="new"), mypage=replace(data.mypage, bio="bio"), custom=custom))
    assert save_ret.is_ok, save_ret

    saved = User.objects.select_related("mypage", "user_plan").get(id=user.id)
    assert (saved.nickname, saved.mypage.bio) == ("new", "bio")
    assert UserAi.objects.filter(user=user).count() == 1
    assert (saved.user_plan.plan, saved.user_plan.is_paid) == (PlanName.FREE, False)
    assert saved.check_password("changed1234")
    assert not saved.is_active
