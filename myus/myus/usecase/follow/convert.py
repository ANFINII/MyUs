from dataclasses import replace
from typing import assert_never
from myus.domain.follow.data import FollowData
from myus.domain.follow.interface import FilterOption, FollowInterface, SortOption, SortType
from myus.domain.user.data import UserAllData
from myus.domain.user.interface import UserInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.analytics import AnalyticsMetric
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.enum.user import FollowSort
from myus.utils.functions.common import create_url
from .dto import FollowUserDTO
from ..analytics.convert import save_analytics_daily_data, user_analytics_data
from ..notification.convert import create_notification_data


@Result.shield_exception()
def save_follow_data(follower: UserAllData, followee: UserAllData, follow: FollowData | None, is_follow: bool) -> Result[int, FatalError]:
    user_repo = injector.get(UserInterface)
    repo = injector.get(FollowInterface)
    follower_id = follower.user.id
    followee_id = followee.user.id
    if follow is None:
        new_ids_ret = repo.bulk_save([FollowData(
            id=0,
            follower_id=follower_id,
            followee_id=followee_id,
            is_active=is_follow,
        )])
        if new_ids_ret.is_err:
            return Result.err(new_ids_ret.err_value)

        new_ids = new_ids_ret.ok_value
        if is_follow:
            notification_ret = create_notification_data(follower_id, followee_id, NotificationTypeNo.FOLLOW, new_ids[0], NotificationObjectType.FOLLOW)
            if notification_ret.is_err:
                return Result.err(notification_ret.err_value)
    else:
        updated_follow = replace(follow, is_active=is_follow)
        save_ret = repo.bulk_save([updated_follow])
        if save_ret.is_err:
            return Result.err(save_ret.err_value)

    is_active = follow.is_active if follow is not None else False
    if is_active != is_follow:
        metric = AnalyticsMetric.FOLLOW if is_follow else AnalyticsMetric.UNFOLLOW
        analytics_ret = user_analytics_data(followee_id)
        if analytics_ret.is_err:
            return Result.err(analytics_ret.err_value)

        analytics = analytics_ret.ok_value
        count_ret = save_analytics_daily_data(analytics, metric)
        if count_ret.is_err:
            return Result.err(count_ret.err_value)

    follower_count_ret = repo.count(FilterOption(followee_id=followee_id, is_active=True))
    if follower_count_ret.is_err:
        return Result.err(follower_count_ret.err_value)

    followee_count_ret = repo.count(FilterOption(follower_id=follower_id, is_active=True))
    if followee_count_ret.is_err:
        return Result.err(followee_count_ret.err_value)

    follower_count = follower_count_ret.ok_value
    followee_count = followee_count_ret.ok_value
    follow_count_ret = user_repo.save_follow_count(follower_id, followee_id, follower_count, followee_count)
    if follow_count_ret.is_err:
        return Result.err(follow_count_ret.err_value)

    return Result.ok(follower_count)


def follow_sort_option(sort: FollowSort) -> SortOption:
    match sort:
        case FollowSort.LATEST:
            return SortOption()
        case FollowSort.OLDEST:
            return SortOption(is_asc=True)
        case FollowSort.FOLLOWER_COUNT:
            return SortOption(sort_type=SortType.FOLLOWER_COUNT)
        case _:
            assert_never(sort)


def convert_follow_user(user: UserAllData) -> FollowUserDTO:
    return FollowUserDTO(
        ulid=user.user.ulid,
        avatar=create_url(user.user.avatar),
        nickname=user.user.nickname,
        bio=user.mypage.bio,
        follower_count=user.mypage.follower_count,
        followee_count=user.mypage.followee_count,
    )
