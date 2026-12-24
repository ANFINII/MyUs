from django_ulid.models import ulid
from myus.db.models.channel import Channel
from myus.domain.channel.data import ChannelData, ChannelOwnerData


def convert_data(obj: Channel) -> ChannelData:
    return ChannelData(
        id=obj.id,
        ulid=obj.ulid,
        avatar=obj.avatar.name or "",
        name=obj.name,
        description=obj.description,
        subscriber_count=obj.subscriber_count,
        is_default=obj.is_default,
        ad_share_started_at=obj.ad_share_started_at,
        archived_at=obj.archived_at,
        created_at=obj.created_at,
        owner=ChannelOwnerData(
            id=obj.owner_id,
            ulid=obj.owner.ulid,
            nickname=obj.owner.nickname,
            avatar=obj.owner.avatar.name or "",
            banned_at=obj.owner.banned_at,
        ),
    )


def marshal_data(data: ChannelData) -> Channel:
    return Channel(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        owner_id=data.owner.id,
        avatar=data.avatar,
        name=data.name,
        description=data.description,
        subscriber_count=data.subscriber_count,
        is_default=data.is_default,
        ad_share_started_at=data.ad_share_started_at,
        archived_at=data.archived_at,
    )
