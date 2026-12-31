import datetime
from dataclasses import replace
from ninja import UploadedFile
from myus.domain.payment.plan import get_plan
from myus.domain.user.data import UserProfileData, UserCustomAiData, UserNotificationData
from myus.domain.user.interface import FilterOption, PageOption, SortOption, UserInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FindError, ForbiddenError, InputError, NotFoundError, Result, ValidationError, WriteError
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.upload import ImageUpload
from myus.utils.functions.crypto import encrypt_secret
from myus.utils.functions.mail import send_template_mail
from myus.utils.functions.map import country_locale, mail_locale
from myus.utils.functions.media import save_avatar_upload, save_banner_upload, validate_uploads
from .dto import UserProfileDTO, UserMypageDTO, UserCustomDTO, UserNotificationDTO
from ..user.convert import get_ai_repository, save_user_setting_data
from ..user.core import get_user_data


AI_KEY_SUFFIX_LENGTH = 4


@Result.shield_exception()
def update_profile(user_id: int, input: UserProfileDTO, avatar_file: UploadedFile) -> Result[None, InputError]:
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

    avatar = save_avatar_upload(avatar_file, ImageUpload.USER, base.ulid) if avatar_file else base.avatar

    user = replace(
        base,
        avatar=avatar,
        email=input.email,
        username=input.username,
        nickname=input.nickname,
    )

    profile = UserProfileData(
        last_name=input.last_name,
        first_name=input.first_name,
        born_on=datetime.date(year=input.year, month=input.month, day=input.day),
        gender=input.gender,
        phone=input.phone,
        country=input.country,
        postal_code=input.postal_code,
        prefecture=input.prefecture,
        city=input.city,
        street=input.street,
    )

    save_data = replace(data, user=user, profile=profile)
    save_ret = save_user_setting_data(save_data)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    if input.email != base.email:
        locale = country_locale(profile.country)
        if not send_template_mail(f"registration/email/{mail_locale(locale).value}/moved", {}, base.email):
            log.error("email changed notice not sent", user_id=user_id)

    return Result.ok(None)


@Result.shield_exception()
def update_mypage(user_id: int, input: UserMypageDTO, banner_file: UploadedFile) -> Result[None, InputError]:
    upload_ret = validate_uploads([(banner_file, ImageUpload.USER)])
    if upload_ret.is_err:
        return Result.err(upload_ret.err_value)

    data_ret = get_user_data(user_id)
    if data_ret.is_err:
        return Result.err(data_ret.err_value)

    data = data_ret.ok_value
    if data is None:
        return Result.err(NotFoundError("error.saveFailed"))

    banner = save_banner_upload(banner_file, data.user.ulid) if banner_file else data.mypage.banner

    mypage = replace(
        data.mypage,
        banner=banner,
        email=input.email,
        bio=input.bio,
    )

    save_data = replace(data, mypage=mypage)
    save_ret = save_user_setting_data(save_data)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def update_custom(user_id: int, input: UserCustomDTO) -> Result[None, FindError]:
    data_ret = get_user_data(user_id)
    if data_ret.is_err:
        return Result.err(data_ret.err_value)

    data = data_ret.ok_value
    if data is None:
        return Result.err(NotFoundError("error.saveFailed"))

    custom = replace(data.custom, bar_color=input.bar_color, audio_bar_color=input.audio_bar_color, player_color=input.player_color, ai_provider=input.ai_provider, is_ad_shown=input.is_ad_shown, is_search_tag_shown=input.is_search_tag_shown, is_history_saved=input.is_history_saved)
    save_data = replace(data, custom=custom)
    save_ret = save_user_setting_data(save_data)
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

    ai = UserCustomAiData(provider=provider, encrypted_key=encrypt_secret(key), key_suffix=key[-AI_KEY_SUFFIX_LENGTH:])
    ais = [a for a in data.custom.ais if a.provider != provider] + [ai]
    custom = replace(data.custom, ai_provider=data.custom.ai_provider or provider, ais=ais)
    save_ret = save_user_setting_data(replace(data, custom=custom))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_custom_ai(user_id: int, provider: AiProvider) -> Result[None, FindError]:
    data_ret = get_user_data(user_id)
    if data_ret.is_err:
        return Result.err(data_ret.err_value)

    data = data_ret.ok_value
    if data is None:
        return Result.err(NotFoundError("error.saveFailed"))

    ais = [a for a in data.custom.ais if a.provider != provider]
    ai_provider = data.custom.ai_provider if data.custom.ai_provider != provider else (ais[0].provider if len(ais) > 0 else None)
    custom = replace(data.custom, ai_provider=ai_provider, ais=ais)
    save_ret = save_user_setting_data(replace(data, custom=custom))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def update_notification(user_id: int, input: UserNotificationDTO) -> Result[None, FindError]:
    data_ret = get_user_data(user_id)
    if data_ret.is_err:
        return Result.err(data_ret.err_value)

    data = data_ret.ok_value
    if data is None:
        return Result.err(NotFoundError("error.saveFailed"))

    notification = UserNotificationData(
        sound_mode=input.sound_mode,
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
        is_relation=input.is_relation,
    )

    save_data = replace(data, notification=notification)
    save_ret = save_user_setting_data(save_data)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)
