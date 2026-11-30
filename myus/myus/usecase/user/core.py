import datetime
from dataclasses import replace
from ninja import UploadedFile
from myus.domain.comment.interface import CommentInterface, FilterOption as CommentFilterOption, PageOption as CommentPageOption, SortOption as CommentSortOption
from myus.domain.media.common import FilterOption as MediaFilterOption, PageOption as MediaPageOption, SortOption as MediaSortOption
from myus.domain.payment.plan import get_plan
from myus.domain.user.data import ProfileData, UserAllData, UserNotificationData
from myus.domain.user.interface import FilterOption, PageOption, SortOption, UserInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, FindError, ForbiddenError, InputError, NotFoundError, Result, ValidationError, WriteError
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.analytics import AnalyticsObjectType, AnalyticsMetric
from myus.utils.enum.media import MediaType
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.enum.upload import ImageUpload
from myus.utils.functions.crypto import encrypt_secret
from myus.utils.functions.media import save_upload, validate_uploads
from myus.utils.functions.validation import has_birthday, has_email, has_number, has_password, has_username, has_weak_password
from ._convert import get_ai_repository, save_user_data
from ..analytics._convert import save_analytics_count_data
from ..dto.user import LikeDTO, SettingCustomDTO, SettingMypageDTO, SettingNotificationDTO, SettingProfileDTO, SignupDTO
from ..media._convert import get_media_repository
from ..notification._convert import create_notification_data, delete_notification_data


AI_KEY_SUFFIX_LENGTH = 4


@Result.shield_exception()
def get_user_data(user_id: int = 0, ulid: str = "") -> Result[UserAllData | None, FatalError]:
    repo = injector.get(UserInterface)
    ids_ret = repo.get_ids(FilterOption(id=user_id, ulid=ulid), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.ok(None)

    users_ret = repo.bulk_get(ids)
    if users_ret.is_err:
        return Result.err(users_ret.err_value)

    users = users_ret.ok_value
    return Result.ok(users[0])


@Result.shield_exception()
def update_profile(user_id: int, input: SettingProfileDTO, avatar_file: UploadedFile) -> Result[None, InputError]:
    upload_ret = validate_uploads([(avatar_file, ImageUpload.USER)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    data_ret = get_user_data(user_id)
    if data_ret.is_err:
        return Result.err(data_ret.err_value)

    data = data_ret.ok_value
    if data is None:
        return Result.err(NotFoundError("error.saveFailed"))

    base = data.user
    repo = injector.get(UserInterface)
    registered_checks = [
        (input.email, base.email, FilterOption(email=input.email), "error.emailTaken"),
        (input.username, base.username, FilterOption(username=input.username), "error.usernameTaken"),
        (input.nickname, base.nickname, FilterOption(nickname=input.nickname), "error.nicknameTaken"),
    ]
    for value, current, filter, message in registered_checks:
        if len(value) == 0 or value == current:
            continue

        ids_ret = repo.get_ids(filter, SortOption(), PageOption())
        if ids_ret.is_err:
            return Result.err(ids_ret.err_value)

        ids = ids_ret.ok_value
        if any(id != user_id for id in ids):
            return Result.err(ValidationError(message))

    avatar = save_upload(avatar_file, ImageUpload.USER, base.ulid) if avatar_file else base.avatar

    user = replace(
        base,
        avatar=avatar,
        email=input.email,
        username=input.username,
        nickname=input.nickname,
    )

    profile = ProfileData(
        last_name=input.last_name,
        first_name=input.first_name,
        gender=input.gender,
        born_on=datetime.date(year=input.year, month=input.month, day=input.day),
        phone=input.phone,
        country=input.country,
        postal_code=input.postal_code,
        prefecture=input.prefecture,
        city=input.city,
        street=input.street,
    )

    save_data = replace(data, user=user, profile=profile)
    save_ret = save_user_data(save_data)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def update_mypage(user_id: int, input: SettingMypageDTO, banner_file: UploadedFile) -> Result[None, InputError]:
    upload_ret = validate_uploads([(banner_file, ImageUpload.USER)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    data_ret = get_user_data(user_id)
    if data_ret.is_err:
        return Result.err(data_ret.err_value)

    data = data_ret.ok_value
    if data is None:
        return Result.err(NotFoundError("error.saveFailed"))

    banner = save_upload(banner_file, ImageUpload.USER, data.user.ulid) if banner_file else data.mypage.banner

    mypage = replace(
        data.mypage,
        banner=banner,
        email=input.email,
        bio=input.bio,
        measurement_id=input.measurement_id,
    )

    save_data = replace(data, mypage=mypage)
    save_ret = save_user_data(save_data)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def update_custom(user_id: int, input: SettingCustomDTO) -> Result[None, FindError]:
    data_ret = get_user_data(user_id)
    if data_ret.is_err:
        return Result.err(data_ret.err_value)

    data = data_ret.ok_value
    if data is None:
        return Result.err(NotFoundError("error.saveFailed"))

    custom = replace(data.custom, bar_color=input.bar_color, player_color=input.player_color, is_ad_shown=input.is_ad_shown)
    save_data = replace(data, custom=custom)
    save_ret = save_user_data(save_data)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_custom_ai(user_id: int, provider: AiProvider, api_key: str) -> Result[None, WriteError]:
    data_ret = get_user_data(user_id)
    if data_ret.is_err:
        return Result.err(data_ret.err_value)

    data = data_ret.ok_value
    if data is None:
        return Result.err(NotFoundError("error.saveFailed"))

    plan = get_plan(data.user_plan.plan)
    if plan is None or not plan.is_ai:
        log.info("plan required", user_id=user_id)
        return Result.err(ForbiddenError("error.aiPlanRequired"))

    key = api_key.strip()
    if len(key) < AI_KEY_SUFFIX_LENGTH:
        return Result.err(ValidationError("error.aiKeyInvalid"))

    verify_ret = get_ai_repository(provider).verify_key(key)
    if verify_ret.is_err:
        return Result.err(verify_ret.err_value)

    is_valid = verify_ret.ok_value
    if not is_valid:
        return Result.err(ValidationError("error.aiKeyInvalid"))

    custom = replace(data.custom, ai_provider=provider, ai_encrypted_key=encrypt_secret(key), ai_key_suffix=key[-AI_KEY_SUFFIX_LENGTH:])
    save_ret = save_user_data(replace(data, custom=custom))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_custom_ai(user_id: int) -> Result[None, FindError]:
    data_ret = get_user_data(user_id)
    if data_ret.is_err:
        return Result.err(data_ret.err_value)

    data = data_ret.ok_value
    if data is None:
        return Result.err(NotFoundError("error.saveFailed"))

    custom = replace(data.custom, ai_provider=None, ai_encrypted_key="", ai_key_suffix="")
    save_ret = save_user_data(replace(data, custom=custom))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def update_notification(user_id: int, input: SettingNotificationDTO) -> Result[None, FindError]:
    data_ret = get_user_data(user_id)
    if data_ret.is_err:
        return Result.err(data_ret.err_value)

    data = data_ret.ok_value
    if data is None:
        return Result.err(NotFoundError("error.saveFailed"))

    notification = UserNotificationData(
        is_video=input.is_video,
        is_audio=input.is_audio,
        is_blog=input.is_blog,
        is_comic=input.is_comic,
        is_picture=input.is_picture,
        is_chat=input.is_chat,
        is_follow=input.is_follow,
        is_reply=input.is_reply,
        is_mention=input.is_mention,
        is_like=input.is_like,
        is_views=input.is_views,
    )

    save_data = replace(data, notification=notification)
    save_ret = save_user_data(save_data)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def like_media(user_id: int, media_type: MediaType, ulid: str) -> Result[LikeDTO, FindError]:
    repo = injector.get(UserInterface)
    media_repo = get_media_repository(media_type)
    ids_ret = media_repo.get_ids(MediaFilterOption(ulid=ulid, is_published=True), MediaSortOption(), MediaPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.err(NotFoundError("error.mediaNotFound"))

    medias_ret = media_repo.bulk_get(ids)
    if medias_ret.is_err:
        return Result.err(medias_ret.err_value)

    medias = medias_ret.ok_value
    like_ret = repo.media_like(user_id, media_type, ids[0])
    if like_ret.is_err:
        return Result.err(like_ret.err_value)

    is_like, like_count = like_ret.ok_value
    metric = AnalyticsMetric.LIKE if is_like else AnalyticsMetric.UNLIKE
    count_ret = save_analytics_count_data(medias[0].channel.owner.id, AnalyticsObjectType(media_type.value), ids[0], metric)
    if count_ret.is_err:
        return Result.err(count_ret.err_value)

    return Result.ok(LikeDTO(is_like=is_like, like_count=like_count))


@Result.shield_exception()
def like_comment(user_id: int, ulid: str) -> Result[LikeDTO, FindError]:
    repo = injector.get(UserInterface)
    comment_repo = injector.get(CommentInterface)
    ids_ret = comment_repo.get_ids(CommentFilterOption(ulid=ulid), CommentSortOption(), CommentPageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) == 0:
        return Result.err(NotFoundError("error.commentNotFound"))

    like_ret = repo.comment_like(user_id, ids[0])
    if like_ret.is_err:
        return Result.err(like_ret.err_value)

    is_like, like_count = like_ret.ok_value
    if is_like:
        comments_ret = comment_repo.bulk_get(ids)
        if comments_ret.is_err:
            return Result.err(comments_ret.err_value)

        comments = comments_ret.ok_value
        comment = comments[0]
        create_ret = create_notification_data(user_id, comment.author_id, NotificationTypeNo.LIKE, comment.id, NotificationObjectType.COMMENT)
        if create_ret.is_err:
            return Result.err(create_ret.err_value)
    else:
        delete_ret = delete_notification_data(NotificationObjectType.COMMENT, [ids[0]], NotificationTypeNo.LIKE, user_id)
        if delete_ret.is_err:
            return Result.err(delete_ret.err_value)

    return Result.ok(LikeDTO(is_like=is_like, like_count=like_count))


@Result.shield_exception()
def signup_check(data: SignupDTO) -> Result[str, FatalError]:
    password1 = data.password1
    password2 = data.password2

    if has_email(data.email):
        return Result.ok("error.emailInvalid")

    if has_username(data.username):
        return Result.ok("error.usernameInvalid")

    if has_number(data.last_name):
        return Result.ok("error.lastNameInvalid")

    if has_number(data.first_name):
        return Result.ok("error.firstNameInvalid")

    if has_birthday(int(data.year), int(data.month), int(data.day)):
        return Result.ok("error.birthdayInvalid")

    if password1 != password2:
        return Result.ok("error.passwordMismatch")

    if has_password(password1):
        return Result.ok("error.passwordInvalid")

    if has_weak_password(password1, data.username, data.email, data.nickname):
        return Result.ok("error.passwordWeak")

    repo = injector.get(UserInterface)
    registered_checks = [
        (data.email, FilterOption(email=data.email), "error.emailTaken"),
        (data.username, FilterOption(username=data.username), "error.usernameTaken"),
        (data.nickname, FilterOption(nickname=data.nickname), "error.nicknameTaken"),
    ]
    for value, filter, message in registered_checks:
        if len(value) == 0:
            continue

        ids_ret = repo.get_ids(filter, SortOption(), PageOption())
        if ids_ret.is_err:
            return Result.err(ids_ret.err_value)

        ids = ids_ret.ok_value
        if len(ids) > 0:
            return Result.ok(message)

    return Result.ok("")
