from typing import assert_never
from django_ulid.models import ulid
from django.contrib.auth.hashers import make_password
from myus.db.models.media import Video, Audio, Blog, Comic, Picture, Chat
from myus.db.models.user import User, UserProfile, UserMypage, UserCustom, UserNotification, UserPlan
from myus.domain.user.data import UserMypageData, UserProfileData, UserAllData, UserCustomData, UserCustomAiData, UserData, UserNotificationData, UserPlanData
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.i18n import Country
from myus.utils.enum.media import MediaType
from myus.utils.enum.user import BarColor, PlayerColor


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
        custom=user_custom_data(user.custom),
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


def user_custom_data(user_custom: UserCustom) -> UserCustomData:
    return UserCustomData(
        bar_color=BarColor(user_custom.bar_color),
        player_color=PlayerColor(user_custom.player_color),
        is_ad_shown=user_custom.is_ad_shown,
        is_history_paused=user_custom.is_history_paused,
        ai=user_custom_ai_data(user_custom) if user_custom.ai_provider else None,
    )


def user_custom_ai_data(user_custom: UserCustom) -> UserCustomAiData:
    return UserCustomAiData(
        provider=AiProvider(user_custom.ai_provider),
        encrypted_key=user_custom.ai_encrypted_key,
        key_suffix=user_custom.ai_key_suffix,
    )

def user_notification_data(user_notification: UserNotification) -> UserNotificationData:
    return UserNotificationData(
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
        avatar=data.avatar,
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
        banner=mypage.banner,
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
        player_color=custom.player_color,
        is_ad_shown=custom.is_ad_shown,
        is_history_paused=custom.is_history_paused,
        ai_provider=custom.ai.provider.value if custom.ai else "",
        ai_encrypted_key=custom.ai.encrypted_key if custom.ai else "",
        ai_key_suffix=custom.ai.key_suffix if custom.ai else "",
    )

def marshal_user_notification_data(user: User, data: UserAllData) -> UserNotification:
    notification = data.notification
    return UserNotification(
        user=user,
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


def get_media_model(media_type: MediaType) -> type[Video] | type[Audio] | type[Blog] | type[Comic] | type[Picture] | type[Chat]:
    match media_type:
        case MediaType.VIDEO:
            return Video
        case MediaType.AUDIO:
            return Audio
        case MediaType.BLOG:
            return Blog
        case MediaType.COMIC:
            return Comic
        case MediaType.PICTURE:
            return Picture
        case MediaType.CHAT:
            return Chat
        case _:
            assert_never(media_type)
