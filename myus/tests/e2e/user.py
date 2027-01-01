import sys
from django.conf import settings
from myus.usecase.auth.core import signup_user
from myus.usecase.auth.dto import SignupDTO
from myus.utils.enum.i18n import Country
from myus.utils.enum.user import GenderType


def main(name: str) -> None:
    if settings.DATABASES["default"]["NAME"] != "myus_e2e":
        sys.exit("UI テストの DB ではないので止める")

    password = "e2e-Passw0rd!"
    dto = SignupDTO(token="", email=f"{name}@example.com", username=name, nickname=name, last_name="試験", first_name="太郎", password1=password, password2=password, year=1990, month=1, day=1, gender=GenderType.MALE, country=Country.JP)
    ret = signup_user(dto)
    if ret.is_err:
        sys.exit(ret.err_value.message)
