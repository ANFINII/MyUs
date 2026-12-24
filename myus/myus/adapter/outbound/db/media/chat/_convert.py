from django_ulid.models import ulid
from myus.db.models.media import Chat
from myus.domain.category.data import CategoryData
from myus.domain.channel.data import ChannelData, ChannelOwnerData
from myus.domain.hashtag.data import HashtagData
from myus.domain.media.chat.data import ChatData


def convert_data(obj: Chat, hashtags: list[HashtagData]) -> ChatData:
    assert hasattr(obj, "like_count"), "like_count is required"
    assert hasattr(obj, "thread_total"), "thread_total is required"
    assert hasattr(obj, "joined_total"), "joined_total is required"
    return ChatData(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        thumbnail=obj.thumbnail.name or "",
        ends_on=obj.ends_on,
        sale_ends_on=obj.sale_ends_on,
        view_count=obj.view_count,
        like_count=obj.like_count,
        thread_count=obj.thread_total,
        joined_count=obj.joined_total,
        is_limited=obj.is_limited,
        is_published=obj.is_published,
        published_at=obj.published_at,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        channel=ChannelData(
            id=obj.channel.id,
            ulid=obj.channel.ulid,
            avatar=obj.channel.avatar.name or "",
            name=obj.channel.name,
            description=obj.channel.description,
            subscriber_count=obj.channel.subscriber_count,
            is_default=obj.channel.is_default,
            ad_share_started_at=obj.channel.ad_share_started_at,
            archived_at=obj.channel.archived_at,
            created_at=obj.channel.created_at,
            owner=ChannelOwnerData(
                id=obj.channel.owner_id,
                ulid=obj.channel.owner.ulid,
                nickname=obj.channel.owner.nickname,
                avatar=obj.channel.owner.avatar.name or "",
                banned_at=obj.channel.owner.banned_at,
            ),
        ),
        category=CategoryData(
            id=obj.category.id,
            ulid=obj.category.ulid,
            jp_name=obj.category.jp_name,
            en_name=obj.category.en_name,
        ),
        hashtags=hashtags,
    )


def marshal_data(data: ChatData) -> Chat:
    return Chat(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        channel_id=data.channel.id,
        category_id=data.category.id,
        title=data.title,
        content=data.content,
        thumbnail=data.thumbnail,
        ends_on=data.ends_on,
        sale_ends_on=data.sale_ends_on,
        view_count=data.view_count,
        is_limited=data.is_limited,
        is_published=data.is_published,
        published_at=data.published_at,
    )
