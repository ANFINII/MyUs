from django_ulid.models import ulid
from django.contrib.auth.hashers import make_password
from myus.db.models.user import User, UserProfile, UserMypage, UserCustom, UserAi, UserNotification, UserPlan
from myus.domain.user.data import UserMypageData, UserProfileData, UserAllData, UserCustomData, UserCustomAiData, UserData, UserNotificationData, UserPlanData
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.i18n import Country
from myus.utils.enum.notification import SoundMode
from myus.utils.enum.user import BarColor, AudioBarColor, PlayerColor


def convert_data(user: User) -> UserAllData:
    assert hasattr(user, "profile"), "UserProfile is required"
    assert hasattr(user, "mypage"), "UserMypage is required"
    assert hasattr(user, "custom"), "Custom is required"
    assert hasattr(user, "notification"), "Notification is required"
    assert hasattr(user, "user_plan"), "User plan is required"

    return UserAllData(
        user=user_data(user),
        profile=profile_data(user.profile),
        mypage=mypage_data(user.mypage),
        custom=user_custom_data(user.custom, list(user.ais.all())),
        notification=user_notification_data(user.notification),
        user_plan=user_plan_data(user.user_plan),
    )


def user_data(user: User) -> UserData:
    return UserData(
        id=user.id,
        ulid=user.ulid,
        avatar=user.avatar.name or "",
        password=user.password,
        email=user.email,
        username=user.username,
        nickname=user.nickname,
        is_active=user.is_active,
        is_staff=user.is_staff,
        joined_at=user.joined_at,
        banned_at=user.banned_at,
    )


def profile_data(profile: UserProfile) -> UserProfileData:
    return UserProfileData(
        last_name=profile.last_name,
        first_name=profile.first_name,
        born_on=profile.born_on,
        gender=profile.gender,
        phone=profile.phone,
        country=Country(profile.country),
        postal_code=profile.postal_code,
        prefecture=profile.prefecture,
        city=profile.city,
        street=profile.street,
    )


def mypage_data(mypage: UserMypage) -> UserMypageData:
    return UserMypageData(
        banner=mypage.banner.name or "",
        email=mypage.email,
        bio=mypage.bio,
        follower_count=mypage.follower_count,
        followee_count=mypage.followee_count,
    )


def user_custom_data(user_custom: UserCustom, user_ais: list[UserAi]) -> UserCustomData:
    return UserCustomData(
        bar_color=BarColor(user_custom.bar_color),
        audio_bar_color=AudioBarColor(user_custom.audio_bar_color),
        player_color=PlayerColor(user_custom.player_color),
        ai_provider=AiProvider(user_custom.ai_provider) if user_custom.ai_provider else None,
        is_ad_shown=user_custom.is_ad_shown,
        is_search_tag_shown=user_custom.is_search_tag_shown,
        is_history_saved=user_custom.is_history_saved,
        ais=[user_custom_ai_data(ai) for ai in user_ais],
    )


def user_custom_ai_data(user_ai: UserAi) -> UserCustomAiData:
    return UserCustomAiData(
        provider=AiProvider(user_ai.provider),
        encrypted_key=user_ai.encrypted_key,
        key_suffix=user_ai.key_suffix,
    )

def user_notification_data(user_notification: UserNotification) -> UserNotificationData:
    return UserNotificationData(
        sound_mode=SoundMode(user_notification.sound_mode),
        is_video=user_notification.is_video,
        is_audio=user_notification.is_audio,
        is_blog=user_notification.is_blog,
        is_comic=user_notification.is_comic,
        is_picture=user_notification.is_picture,
        is_chat=user_notification.is_chat,
        is_follow=user_notification.is_follow,
        is_reply=user_notification.is_reply,
        is_mention=user_notification.is_mention,
        is_like=user_notification.is_like,
        is_views=user_notification.is_views,
        is_relation=user_notification.is_relation,
    )


def user_plan_data(user_plan: UserPlan) -> UserPlanData:
    return UserPlanData(
        plan=user_plan.plan,
        is_paid=user_plan.is_paid,
        started_at=user_plan.started_at,
        ends_at=user_plan.ends_at,
    )


def marshal_user_data(data: UserData) -> User:
    return User(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        avatar=data.avatar or User.img,
        password=make_password(data.password) if data.id == 0 else data.password,
        email=data.email,
        username=data.username,
        nickname=data.nickname,
        is_active=data.is_active,
    )


def marshal_profile_data(user: User, data: UserAllData) -> UserProfile:
    profile = data.profile
    return UserProfile(
        user=user,
        last_name=profile.last_name,
        first_name=profile.first_name,
        gender=profile.gender,
        born_on=profile.born_on,
        phone=profile.phone,
        country=profile.country,
        postal_code=profile.postal_code,
        prefecture=profile.prefecture,
        city=profile.city,
        street=profile.street,
    )


def marshal_mypage_data(user: User, data: UserAllData) -> UserMypage:
    mypage = data.mypage
    return UserMypage(
        user=user,
        banner=mypage.banner or UserMypage.img,
        email=mypage.email,
        bio=mypage.bio,
        follower_count=mypage.follower_count,
        followee_count=mypage.followee_count,
    )


def marshal_user_custom_data(user: User, data: UserAllData) -> UserCustom:
    custom = data.custom
    return UserCustom(
        user=user,
        bar_color=custom.bar_color,
        audio_bar_color=custom.audio_bar_color,
        player_color=custom.player_color,
        ai_provider=custom.ai_provider.value if custom.ai_provider else "",
        is_ad_shown=custom.is_ad_shown,
        is_search_tag_shown=custom.is_search_tag_shown,
        is_history_saved=custom.is_history_saved,
    )


def marshal_user_ai_data(user: User, data: UserAllData) -> list[UserAi]:
    return [UserAi(user=user, provider=ai.provider.value, encrypted_key=ai.encrypted_key, key_suffix=ai.key_suffix) for ai in data.custom.ais]

def marshal_user_notification_data(user: User, data: UserAllData) -> UserNotification:
    notification = data.notification
    return UserNotification(
        user=user,
        sound_mode=notification.sound_mode,
        is_video=notification.is_video,
        is_audio=notification.is_audio,
        is_blog=notification.is_blog,
        is_comic=notification.is_comic,
        is_picture=notification.is_picture,
        is_chat=notification.is_chat,
        is_follow=notification.is_follow,
        is_reply=notification.is_reply,
        is_mention=notification.is_mention,
        is_like=notification.is_like,
        is_views=notification.is_views,
        is_relation=notification.is_relation,
    )


def marshal_user_plan_data(user: User, data: UserAllData) -> UserPlan:
    user_plan = data.user_plan
    return UserPlan(
        user=user,
        plan=user_plan.plan,
        is_paid=user_plan.is_paid,
        started_at=user_plan.started_at,
        ends_at=user_plan.ends_at,
    )
