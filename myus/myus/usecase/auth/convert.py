import hmac
from django.utils import timezone
from myus.domain.channel.data import ChannelData, ChannelOwnerData
from myus.domain.channel.interface import ChannelInterface
from myus.domain.user.data import UserAllData
from myus.domain.user.interface import UserInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.functions.common import new_ulid
from myus.utils.functions.token import password_fingerprint


@Result.shield_exception()
def get_active_user_data(user_id: int) -> Result[UserAllData | None, FatalError]:
    repo = injector.get(UserInterface)
    ret = repo.bulk_get([user_id])
    if ret.is_err:
        return Result.err(ret.err_value)

    users = ret.ok_value
    if len(users) == 0 or not users[0].user.is_active:
        return Result.ok(None)

    return Result.ok(users[0])


@Result.shield_exception()
def create_user_data(data: UserAllData, channel_name: str) -> Result[None, FatalError]:
    repo = injector.get(UserInterface)
    channel_repo = injector.get(ChannelInterface)
    user_ret = repo.bulk_save(objs=[data])
    if user_ret.is_err:
        return Result.err(user_ret.err_value)

    user_ids = user_ret.ok_value
    channel_ret = channel_repo.bulk_save([ChannelData(
        id=0,
        ulid=new_ulid(),
        avatar="",
        name=channel_name,
        description="",
        subscriber_count=0,
        is_default=True,
        archived_at=None,
        created_at=timezone.now(),
        owner=ChannelOwnerData(id=user_ids[0], ulid="", nickname="", avatar=""),
    )])
    if channel_ret.is_err:
        return Result.err(channel_ret.err_value)

    return Result.ok(None)


def is_same_password(fingerprint: object, password_hash: str) -> bool:
    if not isinstance(fingerprint, str):
        return False
    return hmac.compare_digest(fingerprint, password_fingerprint(password_hash))
