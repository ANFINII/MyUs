from django.db import transaction
from django.db.models import Q
from django.db.models.query import QuerySet
from myus.db.models.user import User, UserProfile, UserMypage, UserCustom, UserAi, UserNotification, UserPlan
from myus.domain.user.data import UserAllData
from myus.domain.user.interface import FilterOption, PageOption, SortOption, UserInterface
from myus.domain.user.validation import validate
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_mypage_data, marshal_user_ai_data, marshal_user_custom_data, marshal_user_notification_data, marshal_profile_data, marshal_user_data, marshal_user_plan_data
from ..common import get_save_new_ids, page_queryset, sort_ids


USER_FIELDS = ["avatar", "username", "nickname", "email", "password", "is_active"]
SETTING_USER_FIELDS = ["avatar", "username", "nickname", "email"]
PROFILE_FIELDS = [
    "last_name", "first_name", "born_on", "gender", "phone",
    "country", "postal_code", "prefecture", "city", "street",
]
MYPAGE_FIELDS = ["banner", "email", "bio"]
CUSTOM_FIELDS = ["bar_color", "audio_bar_color", "player_color", "ai_provider", "is_ad_shown", "is_search_tag_shown", "is_history_saved"]
NOTIFICATION_FIELDS = [
    "sound_mode", "is_video", "is_audio", "is_blog", "is_comic", "is_picture",
    "is_chat", "is_follow", "is_reply", "is_mention", "is_like", "is_views", "is_relation",
]
USER_PLAN_FIELDS = ["plan", "is_paid", "started_at", "ends_at"]


def save_settings(users: list[User], objs: list[UserAllData]) -> None:
    UserProfile.objects.bulk_create(
        [marshal_profile_data(user, o) for user, o in zip(users, objs)],
        update_conflicts=True,
        update_fields=PROFILE_FIELDS,
    )
    UserMypage.objects.bulk_create(
        [marshal_mypage_data(user, o) for user, o in zip(users, objs)],
        update_conflicts=True,
        update_fields=MYPAGE_FIELDS,
    )
    UserCustom.objects.bulk_create(
        [marshal_user_custom_data(user, o) for user, o in zip(users, objs)],
        update_conflicts=True,
        update_fields=CUSTOM_FIELDS,
    )
    UserAi.objects.filter(user__in=users).delete()
    UserAi.objects.bulk_create([ai for user, o in zip(users, objs) for ai in marshal_user_ai_data(user, o)])
    UserNotification.objects.bulk_create(
        [marshal_user_notification_data(user, o) for user, o in zip(users, objs)],
        update_conflicts=True,
        update_fields=NOTIFICATION_FIELDS,
    )


class UserRepository(UserInterface):
    def queryset(self) -> QuerySet[User]:
        return User.objects.select_related("profile", "mypage", "custom", "notification", "user_plan").prefetch_related("ais")

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.id:
            q_list.append(Q(id=filter.id))
        if filter.ulid:
            q_list.append(Q(ulid=filter.ulid))
        if len(filter.ulids) > 0:
            q_list.append(Q(ulid__in=filter.ulids))
        if filter.email:
            q_list.append(Q(email=filter.email))
        if filter.username:
            q_list.append(Q(username=filter.username))
        if filter.nickname:
            q_list.append(Q(nickname=filter.nickname))
        if filter.is_banned is not None:
            q_list.append(Q(banned_at__isnull=not filter.is_banned))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = User.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[UserAllData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[UserAllData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_user_data(o.user) for o in objs]

        with transaction.atomic():
            new_ids = get_save_new_ids(models, USER_FIELDS)
            save_settings(models, objs)
            UserPlan.objects.bulk_create(
                [marshal_user_plan_data(user, o) for user, o in zip(models, objs)],
                update_conflicts=True,
                update_fields=USER_PLAN_FIELDS,
            )

        return Result.ok(new_ids)

    @Result.shield_exception()
    def save_setting(self, obj: UserAllData) -> Result[None, FatalError]:
        validate_ret = validate(obj)
        if validate_ret.is_err:
            return Result.err(FatalError(f"Invalid Data: {validate_ret.err_value.message}"))

        models = [marshal_user_data(obj.user)]

        with transaction.atomic():
            get_save_new_ids(models, SETTING_USER_FIELDS)
            save_settings(models, [obj])

        return Result.ok(None)

    @Result.shield_exception()
    def authenticate(self, login_id: str, password: str) -> Result[int | None, FatalError]:
        obj = User.objects.filter(username=login_id).first()
        if obj is None:
            obj = User.objects.filter(email=login_id).first()

        if obj is None or not obj.check_password(password):
            return Result.ok(None)

        return Result.ok(obj.id)

    @Result.shield_exception()
    def save_follow_count(self, follower_id: int, followee_id: int, follower_count: int, followee_count: int) -> Result[None, FatalError]:
        with transaction.atomic():
            UserMypage.objects.filter(user_id=follower_id).update(followee_count=followee_count)
            UserMypage.objects.filter(user_id=followee_id).update(follower_count=follower_count)

        return Result.ok(None)
