from dataclasses import dataclass
from myus.utils.enum.user import PlanName


GB = 1024 * 1024 * 1024


@dataclass(frozen=True, slots=True)
class Plan:
    name: str
    max_ad: int
    max_video_size: int
    is_series: bool
    is_ai: bool
    is_hide_global_ad: bool
    is_paid_content: bool
    is_long_hires: bool
    is_high_price: bool
    is_membership: bool
    is_analytics: bool
    is_live: bool
    max_playlist: int | None


PLANS = [
    Plan(
        name=PlanName.FREE.value,
        max_ad=0,
        max_video_size=5 * GB,
        is_series=False,
        is_ai=False,
        is_hide_global_ad=False,
        is_paid_content=False,
        is_long_hires=False,
        is_high_price=False,
        is_membership=False,
        is_analytics=False,
        is_live=False,
        max_playlist=3,
    ),
    Plan(
        name=PlanName.BASIC.value,
        max_ad=1,
        max_video_size=10 * GB,
        is_series=True,
        is_ai=True,
        is_hide_global_ad=False,
        is_paid_content=False,
        is_long_hires=False,
        is_high_price=False,
        is_membership=False,
        is_analytics=False,
        is_live=False,
        max_playlist=None,
    ),
    Plan(
        name=PlanName.STANDARD.value,
        max_ad=2,
        max_video_size=20 * GB,
        is_series=True,
        is_ai=True,
        is_hide_global_ad=True,
        is_paid_content=True,
        is_long_hires=False,
        is_high_price=False,
        is_membership=False,
        is_analytics=False,
        is_live=False,
        max_playlist=None,
    ),
    Plan(
        name=PlanName.PREMIUM.value,
        max_ad=3,
        max_video_size=30 * GB,
        is_series=True,
        is_ai=True,
        is_hide_global_ad=True,
        is_paid_content=True,
        is_long_hires=True,
        is_high_price=True,
        is_membership=True,
        is_analytics=True,
        is_live=True,
        max_playlist=None,
    ),
    Plan(
        name=PlanName.ULTIMATE.value,
        max_ad=4,
        max_video_size=30 * GB,
        is_series=True,
        is_ai=True,
        is_hide_global_ad=True,
        is_paid_content=True,
        is_long_hires=True,
        is_high_price=True,
        is_membership=True,
        is_analytics=True,
        is_live=True,
        max_playlist=None,
    ),
]


PLAN_MAP = {p.name: p for p in PLANS}


def get_plan(name: str) -> Plan | None:
    return PLAN_MAP.get(name)
