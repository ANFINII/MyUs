from dataclasses import replace
from datetime import UTC, date, datetime
from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from myus.domain.user.data import UserAllData, UserData, UserProfileData, UserMypageData, UserCustomData, UserNotificationData, UserPlanData
from myus.domain.user.interface import FilterOption, PageOption, SortOption, UserInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result, ValidateError, ValidationError
from myus.utils.constants.auth import LOGIN_FAILURE_LIMIT
from myus.utils.constants.image import DEFAULT_BANNER
from myus.utils.enum.i18n import Locale
from myus.utils.enum.notification import SoundMode
from myus.utils.enum.user import PlanName, BarColor, AudioBarColor, PlayerColor
from myus.utils.functions.auth import add_failure, clear_failures, get_failure_count
from myus.utils.functions.common import create_frontend_url
from myus.utils.functions.mail import send_template_mail
from myus.utils.functions.map import country_locale, mail_locale
from myus.utils.functions.token import access_token, decode_token, email_change_token, is_revoked, password_reset_token, refresh_token, revoke, signup_token
from myus.utils.functions.transaction import atomic_result
from myus.utils.functions.validation import has_birthday, has_email, has_number, has_password, has_username, has_weak_password
from .convert import cancel_channel_members_data, cancel_user_contracts_data, get_active_user_data, is_same_fingerprint, create_user_data
from .dto import SignupDTO, EmailChangeDTO, PasswordChangeDTO, PasswordResetDTO
from ..user.convert import save_user_setting_data


@Result.shield_exception()
def verify_token(token: str, token_type: str) -> Result[int | None, FatalError]:
    payload = decode_token(token)
    if payload is None:
        return Result.ok(None)

    if payload.get("type") != token_type:
        log.warning("invalid token type", token_type=token_type)
        return Result.ok(None)

    user_id = payload.get("user_id")
    if not isinstance(user_id, int):
        return Result.ok(None)

    jti = payload.get("jti")
    if not isinstance(jti, str):
        return Result.ok(None)

    if is_revoked(jti):
        log.warning("token revoked", user_id=user_id)
        return Result.ok(None)

    ret = get_active_user_data(user_id)
    if ret.is_err:
        return Result.err(ret.err_value)

    user = ret.ok_value
    if user is None:
        log.warning("token user inactive", user_id=user_id)
        return Result.ok(None)

    if not is_same_fingerprint(payload.get("pwd"), user.user.password):
        log.warning("token invalidated by password change", user_id=user_id)
        return Result.ok(None)

    if "current_email" in payload and not is_same_fingerprint(payload["current_email"], user.user.email):
        log.warning("token invalidated by email change", user_id=user_id)
        return Result.ok(None)

    return Result.ok(user_id)


@Result.shield_exception()
def create_auth_tokens(user_id: int) -> Result[tuple[str, str] | None, FatalError]:
    ret = get_active_user_data(user_id)
    if ret.is_err:
        return Result.err(ret.err_value)

    user = ret.ok_value
    if user is None:
        return Result.ok(None)

    email = user.user.email
    password_hash = user.user.password
    return Result.ok((access_token(user_id, email, password_hash), refresh_token(user_id, email, password_hash)))


@Result.shield_exception()
def login_user(username: str, password: str) -> Result[int | None, ValidateError]:
    if get_failure_count(username) >= LOGIN_FAILURE_LIMIT:
        log.warning("blocked: too many attempts", username=username)
        return Result.err(ValidationError("error.loginLocked"))

    if has_username(username) and has_email(username):
        return Result.ok(None)

    repo = injector.get(UserInterface)
    user_id_ret = repo.authenticate(username, password)
    if user_id_ret.is_err:
        return Result.err(user_id_ret.err_value)

    user_id = user_id_ret.ok_value
    if user_id is None:
        add_failure(username)
        return Result.ok(None)

    users_ret = repo.bulk_get([user_id])
    if users_ret.is_err:
        return Result.err(users_ret.err_value)

    users = users_ret.ok_value
    if len(users) == 0:
        add_failure(username)
        return Result.ok(None)

    user = users[0].user
    if user.banned_at is not None:
        return Result.err(ValidationError("error.userBanned"))

    if not user.is_active:
        add_failure(username)
        return Result.ok(None)

    clear_failures(username)
    return Result.ok(user_id)


@Result.shield_exception()
def logout_user(access: str, refresh: str) -> Result[None, FatalError]:
    for token in [access, refresh]:
        payload = decode_token(token)
        if payload is None:
            continue

        jti = payload.get("jti")
        exp = payload.get("exp")
        if not isinstance(jti, str) or not isinstance(exp, int):
            continue

        revoke(jti, datetime.fromtimestamp(exp, tz=UTC))

    return Result.ok(None)


@Result.shield_exception()
def signup_send_email(email: str, locale: Locale) -> Result[str, FatalError]:
    if has_email(email):
        return Result.ok("error.emailInvalid")

    repo = injector.get(UserInterface)
    ret = repo.get_ids(FilterOption(email=email), SortOption(), PageOption())
    if ret.is_err:
        return Result.err(ret.err_value)

    user_ids = ret.ok_value
    mail = mail_locale(locale).value
    if len(user_ids) > 0:
        url = f"{create_frontend_url(locale)}/account/login"
        if not send_template_mail(f"registration/email/{mail}/registered", {"action_url": url}, email):
            return Result.ok("error.mailSendFailed")

        return Result.ok("")

    token = signup_token(email)
    url = f"{create_frontend_url(locale)}/account/signup?token={token}"
    if not send_template_mail(f"registration/email/{mail}/account", {"action_url": url}, email):
        return Result.ok("error.mailSendFailed")

    if settings.DEBUG:
        log.info("verify URL (dev)", url=url)

    return Result.ok("")


@Result.shield_exception()
def signup_verify_token(token: str) -> Result[str | None, FatalError]:
    payload = decode_token(token)
    if payload is None:
        log.warning("invalid token")
        return Result.ok(None)

    if payload.get("type") != "signup":
        log.warning("invalid token type")
        return Result.ok(None)

    email = payload.get("email")
    if not isinstance(email, str) or len(email) == 0:
        log.warning("invalid token email")
        return Result.ok(None)

    repo = injector.get(UserInterface)
    ids_ret = repo.get_ids(FilterOption(email=email), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) > 0:
        log.warning("already registered")
        return Result.ok(None)

    return Result.ok(email)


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


@Result.shield_exception()
def signup_user(input: SignupDTO) -> Result[None, FatalError]:
    user_data = UserAllData(
        user=UserData(
            id=0,
            ulid="",
            avatar="",
            password=input.password1,
            email=input.email,
            username=input.username,
            nickname=input.nickname,
            is_active=True,
            is_staff=False,
            joined_at=datetime.now(),
            banned_at=None,
        ),
        profile=UserProfileData(
            last_name=input.last_name,
            first_name=input.first_name,
            born_on=date(year=input.year, month=input.month, day=input.day),
            gender=input.gender,
            phone="",
            country=input.country,
            postal_code="",
            prefecture="",
            city="",
            street="",
        ),
        mypage=UserMypageData(
            banner=DEFAULT_BANNER,
            email="",
            bio="",
            follower_count=0,
            followee_count=0,
        ),
        custom=UserCustomData(
            bar_color=BarColor.BLUE,
            audio_bar_color=AudioBarColor.AURORA,
            player_color=PlayerColor.DEFAULT,
            ai_provider=None,
            is_ad_shown=True,
            is_search_tag_shown=True,
            is_history_saved=True,
            ais=[],
        ),
        notification=UserNotificationData(
            sound_mode=SoundMode.OFF,
            is_video=False,
            is_audio=False,
            is_blog=False,
            is_comic=False,
            is_picture=False,
            is_chat=False,
            is_follow=True,
            is_reply=True,
            is_mention=True,
            is_like=True,
            is_views=True,
            is_relation=True,
        ),
        user_plan=UserPlanData(
            plan=PlanName.FREE,
            is_paid=False,
            started_at=None,
            ends_at=None,
        ),
    )

    create_ret = atomic_result(lambda: create_user_data(user_data, input.nickname))
    if create_ret.is_err:
        return Result.err(create_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def email_change_send_email(user_id: int, email: str, password: str, locale: Locale) -> Result[str, FatalError]:
    if has_email(email):
        return Result.ok("error.emailInvalid")

    user_ret = get_active_user_data(user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user_data = user_ret.ok_value
    if user_data is None:
        log.error("not found", user_id=user_id)
        return Result.ok("error.userNotFound")

    user = user_data.user
    if not check_password(password, user.password):
        return Result.ok("error.currentPasswordWrong")

    repo = injector.get(UserInterface)
    ids_ret = repo.get_ids(FilterOption(email=email), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if user_id in ids:
        return Result.ok("error.emailTaken")

    mail = mail_locale(locale).value
    if len(ids) > 0:
        url = f"{create_frontend_url(locale)}/account/login"
        if not send_template_mail(f"registration/email/{mail}/registered", {"action_url": url}, email):
            return Result.ok("error.mailSendFailed")

        return Result.ok("")

    token = email_change_token(user_id, email, user.email, user.password)
    url = f"{create_frontend_url(locale)}/setting/email/confirm?token={token}"
    if not send_template_mail(f"registration/email/{mail}/verify", {"action_url": url}, email):
        return Result.ok("error.mailSendFailed")

    if settings.DEBUG:
        log.info("email change URL (dev)", url=url)

    return Result.ok("")


@Result.shield_exception()
def email_change_verify_token(token: str) -> Result[EmailChangeDTO | None, FatalError]:
    verify_ret = verify_token(token, "email_change")
    if verify_ret.is_err:
        return Result.err(verify_ret.err_value)

    user_id = verify_ret.ok_value
    payload = decode_token(token)
    if user_id is None or payload is None:
        return Result.ok(None)

    email = payload.get("email")
    jti = payload.get("jti")
    exp = payload.get("exp")
    if not isinstance(email, str) or not isinstance(jti, str) or not isinstance(exp, int):
        log.warning("invalid token", user_id=user_id)
        return Result.ok(None)

    user_ret = get_active_user_data(user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user_data = user_ret.ok_value
    if user_data is None:
        log.warning("not found", user_id=user_id)
        return Result.ok(None)

    if not is_same_fingerprint(payload.get("current_email"), user_data.user.email):
        log.warning("token invalidated by email change", user_id=user_id)
        return Result.ok(None)

    return Result.ok(EmailChangeDTO(user_id=user_id, email=email, jti=jti, expires_at=datetime.fromtimestamp(exp, tz=UTC)))


@Result.shield_exception()
def change_email(token: str) -> Result[str, FatalError]:
    verify_ret = email_change_verify_token(token)
    if verify_ret.is_err:
        return Result.err(verify_ret.err_value)

    verified = verify_ret.ok_value
    if verified is None:
        return Result.ok("error.linkExpired")

    repo = injector.get(UserInterface)
    ids_ret = repo.get_ids(FilterOption(email=verified.email), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    if len(ids) > 0:
        return Result.ok("error.emailTaken")

    user_ret = get_active_user_data(verified.user_id)
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user_data = user_ret.ok_value
    if user_data is None:
        log.error("not found", user_id=verified.user_id)
        return Result.ok("error.userNotFound")

    save_ret = save_user_setting_data(replace(user_data, user=replace(user_data.user, email=verified.email)))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    revoke(verified.jti, verified.expires_at)

    mail = mail_locale(country_locale(user_data.profile.country)).value
    if not send_template_mail(f"registration/email/{mail}/moved", {}, user_data.user.email):
        log.error("email changed notice not sent", user_id=verified.user_id)

    return Result.ok("")


def notify_password_changed(user_data: UserAllData) -> None:
    locale = country_locale(user_data.profile.country)
    mail = mail_locale(locale).value
    url = f"{create_frontend_url(locale)}/account/reset"
    if not send_template_mail(f"registration/email/{mail}/changed", {"action_url": url}, user_data.user.email):
        log.error("password changed notice not sent", user_id=user_data.user.id)


@Result.shield_exception()
def change_password(user_id: int, input: PasswordChangeDTO) -> Result[str, FatalError]:
    old_password = input.old_password
    password1 = input.password1
    password2 = input.password2
    if password1 != password2:
        return Result.ok("error.newPasswordMismatch")

    if has_password(password1):
        return Result.ok("error.newPasswordInvalid")

    repo = injector.get(UserInterface)
    users_ret = repo.bulk_get([user_id])
    if users_ret.is_err:
        return Result.err(users_ret.err_value)

    users = users_ret.ok_value
    if len(users) == 0:
        log.error("not found", user_id=user_id)
        return Result.ok("error.userNotFound")

    user_data = users[0]
    user = user_data.user
    if not check_password(old_password, user.password):
        return Result.ok("error.currentPasswordWrong")

    if has_weak_password(password1, user.username, user.email, user.nickname):
        return Result.ok("error.passwordWeak")

    new_user = replace(user, password=make_password(password1))
    new_data = replace(user_data, user=new_user)

    save_ret = repo.bulk_save([new_data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    notify_password_changed(user_data)

    return Result.ok("")


@Result.shield_exception()
def password_reset_send_email(email: str, locale: Locale) -> Result[str, FatalError]:
    if has_email(email):
        return Result.ok("error.emailInvalid")

    repo = injector.get(UserInterface)
    ids_ret = repo.get_ids(FilterOption(email=email), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    user_ids = ids_ret.ok_value
    if len(user_ids) == 0:
        return Result.ok("")

    users_ret = repo.bulk_get(user_ids)
    if users_ret.is_err:
        return Result.err(users_ret.err_value)

    users = users_ret.ok_value
    user_data = users[0]
    if not user_data.user.is_active:
        return Result.ok("")

    user = user_data.user
    token = password_reset_token(user.id, user.email, user.password)
    url = f"{create_frontend_url(locale)}/account/reset/confirm?token={token}"
    mail = mail_locale(locale).value
    if not send_template_mail(f"registration/email/{mail}/reset", {"action_url": url}, user.email):
        return Result.ok("error.mailSendFailed")

    if settings.DEBUG:
        log.info("reset URL (dev)", url=url)

    return Result.ok("")


@Result.shield_exception()
def password_reset_verify_token(token: str) -> Result[tuple[int, str] | None, FatalError]:
    payload = decode_token(token)
    if payload is None:
        log.warning("invalid token")
        return Result.ok(None)

    if payload.get("type") != "password_reset":
        log.warning("invalid token type")
        return Result.ok(None)

    user_id = payload.get("user_id")
    if not isinstance(user_id, int):
        log.warning("invalid token user_id")
        return Result.ok(None)

    email = payload.get("email")
    if not isinstance(email, str) or len(email) == 0:
        log.warning("invalid token email")
        return Result.ok(None)

    ret = get_active_user_data(user_id)
    if ret.is_err:
        return Result.err(ret.err_value)

    user = ret.ok_value
    if user is None:
        log.warning("not found", user_id=user_id)
        return Result.ok(None)

    if not is_same_fingerprint(payload.get("pwd"), user.user.password):
        log.warning("token already used", user_id=user_id)
        return Result.ok(None)

    if email != user.user.email:
        log.warning("token invalidated by email change", user_id=user_id)
        return Result.ok(None)

    return Result.ok((user_id, email))


@Result.shield_exception()
def reset_password(input: PasswordResetDTO) -> Result[str, FatalError]:
    verify_ret = password_reset_verify_token(input.token)
    if verify_ret.is_err:
        return Result.err(verify_ret.err_value)

    verified = verify_ret.ok_value
    if verified is None:
        return Result.ok("error.linkExpired")
    user_id, _ = verified

    password1 = input.password1
    password2 = input.password2
    if password1 != password2:
        return Result.ok("error.newPasswordMismatch")

    if has_password(password1):
        return Result.ok("error.newPasswordInvalid")

    repo = injector.get(UserInterface)
    users_ret = repo.bulk_get([user_id])
    if users_ret.is_err:
        return Result.err(users_ret.err_value)

    users = users_ret.ok_value
    if len(users) == 0:
        log.error("not found", user_id=user_id)
        return Result.ok("error.userNotFound")

    user_data = users[0]
    user = user_data.user
    if has_weak_password(password1, user.username, user.email, user.nickname):
        return Result.ok("error.passwordWeak")

    new_user = replace(user, password=make_password(password1))
    new_data = replace(user_data, user=new_user)

    save_ret = repo.bulk_save([new_data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    notify_password_changed(user_data)

    return Result.ok("")


@Result.shield_exception()
def withdraw_user(user_id: int, password: str) -> Result[str, FatalError]:
    repo = injector.get(UserInterface)
    users_ret = repo.bulk_get([user_id])
    if users_ret.is_err:
        return Result.err(users_ret.err_value)

    users = users_ret.ok_value
    if len(users) == 0:
        log.error("not found", user_id=user_id)
        return Result.ok("error.userNotFound")

    user_data = users[0]
    if not check_password(password, user_data.user.password):
        return Result.ok("error.passwordWrong")

    contracts_ret = cancel_user_contracts_data(user_id)
    if contracts_ret.is_err:
        return Result.err(contracts_ret.err_value)

    message = contracts_ret.ok_value
    if len(message) > 0:
        return Result.ok(message)

    new_user = replace(user_data.user, is_active=False)
    new_data = replace(user_data, user=new_user)

    save_ret = repo.bulk_save([new_data])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    locale = country_locale(user_data.profile.country)
    mail = mail_locale(locale).value
    if not send_template_mail(f"registration/email/{mail}/withdrawn", {}, user_data.user.email):
        log.error("withdraw notice not sent", user_id=user_id)

    return Result.ok("")


@Result.shield_exception()
def cancel_banned_contracts() -> Result[int, FatalError]:
    repo = injector.get(UserInterface)
    ids_ret = repo.get_ids(FilterOption(is_banned=True), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    user_ids = ids_ret.ok_value
    canceled_count = 0
    for user_id in user_ids:
        contracts_ret = cancel_user_contracts_data(user_id)
        if contracts_ret.is_err:
            log.error("banned contracts not canceled", user_id=user_id, error=contracts_ret.err_value.message)

        members_ret = cancel_channel_members_data(user_id)
        if members_ret.is_err:
            log.error("banned members not canceled", user_id=user_id, error=members_ret.err_value.message)
            continue

        member_count = members_ret.ok_value
        canceled_count += member_count

    return Result.ok(canceled_count)
