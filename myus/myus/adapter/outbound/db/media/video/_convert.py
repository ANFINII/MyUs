from django_ulid.models import ulid
from myus.db.models.media import Video
from myus.domain.category.data import CategoryData
from myus.domain.channel.data import ChannelData, ChannelOwnerData
from myus.domain.hashtag.data import HashtagData
from myus.domain.media.video.data import VideoData
from myus.utils.enum.media import EncodeStatus


def convert_data(obj: Video) -> VideoData:
    assert hasattr(obj, "like_count"), "like_count is required"
    return VideoData(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        image=obj.image.name or "",
        video=obj.video.name or "",
        convert=obj.convert.name or "",
        encode_status=EncodeStatus(obj.encode_status),
        is_ad_shown=obj.is_ad_shown,
        view_count=obj.view_count,
        like_count=obj.like_count,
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
            archived_at=obj.channel.archived_at,
            created_at=obj.channel.created_at,
            owner=ChannelOwnerData(
                id=obj.channel.owner_id,
                ulid=obj.channel.owner.ulid,
                nickname=obj.channel.owner.nickname,
                avatar=obj.channel.owner.avatar.name or "",
            ),
        ),
        category=CategoryData(
            id=obj.category.id,
            ulid=obj.category.ulid,
            jp_name=obj.category.jp_name,
            en_name=obj.category.en_name,
        ),
        hashtags=[HashtagData(id=h.hashtag.id, ulid=h.hashtag.ulid, name=h.hashtag.name) for h in obj.video_hashtags.all()],
    )


def marshal_data(data: VideoData) -> Video:
    return Video(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        channel_id=data.channel.id,
        category_id=data.category.id,
        title=data.title,
        content=data.content,
        image=data.image,
        video=data.video,
        convert=data.convert,
        encode_status=data.encode_status,
        is_ad_shown=data.is_ad_shown,
        view_count=data.view_count,
        is_limited=data.is_limited,
        is_published=data.is_published,
        published_at=data.published_at,
    )
