from myus.domain.channel.data import ChannelData
from myus.utils.functions.common import create_url
from .schema import ChannelOut, ChannelOwnerOut


def convert_channel(obj: ChannelData) -> ChannelOut:
    data = ChannelOut(
        ulid=obj.ulid,
        avatar=create_url(obj.avatar),
        name=obj.name,
        description=obj.description,
        subscriber_count=obj.subscriber_count,
        is_default=obj.is_default,
        archived_at=obj.archived_at,
        created_at=obj.created_at,
        owner=ChannelOwnerOut(ulid=obj.owner.ulid, nickname=obj.owner.nickname, avatar=create_url(obj.owner.avatar)),
    )
    return data
