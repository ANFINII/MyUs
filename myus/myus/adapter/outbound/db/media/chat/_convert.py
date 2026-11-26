from django_ulid.models import ulid
from myus.db.models.media import Chat
from myus.domain.channel.data import ChannelData
from myus.domain.hashtag.data import HashtagData
from myus.domain.media.chat.data import ChatData


def convert_data(obj: Chat) -> ChatData:
    assert hasattr(obj, "like_count"), "like_count is required"
    assert hasattr(obj, "thread_total"), "thread_total is required"
    assert hasattr(obj, "joined_total"), "joined_total is required"
    category = next(iter(obj.category.all()), None)
    return ChatData(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        read=obj.read,
        like=obj.like_count,
        period=obj.period,
        sale_period=obj.sale_period,
        is_published=obj.is_published,
        published_at=obj.published_at,
        thread_count=obj.thread_total,
        joined_count=obj.joined_total,
        category_ulid=category.ulid if category is not None else "",
        channel=ChannelData(
            id=obj.channel.id,
            ulid=obj.channel.ulid,
            owner_id=obj.channel.owner_id,
            owner_ulid=obj.channel.owner.ulid,
            avatar=obj.channel.avatar.name or "",
            name=obj.channel.name,
            description=obj.channel.description,
            is_default=obj.channel.is_default,
            count=obj.channel.count,
        ),
        hashtags=[HashtagData(id=t.id, ulid=t.ulid, name=t.name) for t in obj.hashtag.all()],
        created_at=obj.created_at,
        updated_at=obj.updated_at,
    )


def marshal_data(data: ChatData) -> Chat:
    return Chat(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        channel_id=data.channel.id,
        title=data.title,
        content=data.content,
        read=data.read,
        period=data.period,
        sale_period=data.sale_period,
        is_published=data.is_published,
        published_at=data.published_at,
    )
