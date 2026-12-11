from myus.utils.common.result import Result, ValidationError
from myus.utils.functions.validation import has_email, has_username, has_number, has_phone, has_postal_code
from .data import UserAllData


def validate(obj: UserAllData) -> Result[None, ValidationError]:
    if has_email(obj.user.email):
        return Result.err(ValidationError("error.emailInvalid"))

    if has_username(obj.user.username):
        return Result.err(ValidationError("error.usernameInvalid"))

    if has_number(obj.profile.last_name):
        return Result.err(ValidationError("error.lastNameInvalid"))

    if has_number(obj.profile.first_name):
        return Result.err(ValidationError("error.firstNameInvalid"))

    if len(obj.profile.phone) > 0 and has_phone(obj.profile.phone):
        return Result.err(ValidationError("error.phoneInvalid"))

    if len(obj.profile.postal_code) > 0 and has_postal_code(obj.profile.postal_code):
        return Result.err(ValidationError("error.postalCodeInvalid"))

    if len(obj.mypage.email) > 0 and has_email(obj.mypage.email):
        return Result.err(ValidationError("error.emailInvalid"))

    ai_providers = [ai.provider for ai in obj.custom.ais]
    if obj.custom.ai_provider not in ai_providers and (obj.custom.ai_provider is not None or len(ai_providers) > 0):
        return Result.err(ValidationError("error.aiProviderInvalid"))

    return Result.ok(None)
