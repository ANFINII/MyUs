from myus.domain.channel.data import ChannelData
from myus.utils.functions.common import create_url
from .schema import ChannelOut, ChannelOwnerOut


def convert_channel(obj: ChannelData) -> ChannelOut:
    data = ChannelOut(
        ulid=obj.ulid,
        avatar=create_url(obj.avatar),
        name=obj.name,
        description=obj.description,
        is_default=obj.is_default,
        subscriber_count=obj.subscriber_count,
        owner=ChannelOwnerOut(ulid=obj.owner.ulid, nickname=obj.owner.nickname, avatar=create_url(obj.owner.avatar)),
    )
    return data
