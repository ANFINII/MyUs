from django_ulid.models import ulid
from myus.db.models.media import Video
from myus.domain.category.data import CategoryData
from myus.domain.channel.data import ChannelData, ChannelOwnerData
from myus.domain.hashtag.data import HashtagData
from myus.domain.media.video.data import VideoData, VideoLiveStateData
from myus.utils.enum.media import EncodeStatus, VideoType
from myus.utils.functions.live import live_status


def convert_data(obj: Video, hashtags: list[HashtagData]) -> VideoData:
    assert hasattr(obj, "like_count"), "like_count is required"
    return VideoData(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        type=VideoType(obj.type),
        thumbnail=obj.thumbnail.name or "",
        video=obj.video.name or "",
        convert=obj.convert.name or "",
        encode_status=EncodeStatus(obj.encode_status),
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
        live=convert_live_state_data(obj),
    )


def convert_live_state_data(obj: Video) -> VideoLiveStateData | None:
    if obj.type != VideoType.LIVE or not hasattr(obj, "video_live"):
        return None
    live = obj.video_live.live
    return VideoLiveStateData(status=live_status(live.started_at, live.ended_at), viewer_count=live.viewer_count, starts_at=live.starts_at)


def marshal_data(data: VideoData) -> Video:
    return Video(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        channel_id=data.channel.id,
        category_id=data.category.id,
        title=data.title,
        content=data.content,
        type=data.type,
        thumbnail=data.thumbnail,
        video=data.video,
        convert=data.convert,
        encode_status=data.encode_status,
        view_count=data.view_count,
        is_limited=data.is_limited,
        is_published=data.is_published,
        published_at=data.published_at,
    )
