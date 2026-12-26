from myus.domain.media.video.data import VideoData
from .schema import VideoLiveOut, VideoOut
from ...metadata.category.convert import convert_category
from ....channel.convert import convert_channel


def convert_videos(objs: list[VideoData], is_owner: bool = False) -> list[VideoOut]:
    data = [
        VideoOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            type=x.type,
            thumbnail=x.thumbnail,
            video=x.video if is_owner or not x.is_limited else "",
            convert=x.convert if is_owner or not x.is_limited else "",
            encode_status=x.encode_status,
            live=VideoLiveOut(status=x.live.status, viewer_count=x.live.viewer_count, starts_at=x.live.starts_at) if x.live else None,
            view_count=x.view_count,
            like_count=x.like_count,
            is_limited=x.is_limited,
            is_published=x.is_published,
            published_at=x.published_at,
            created_at=x.created_at,
            updated_at=x.updated_at,
            channel=convert_channel(x.channel),
            category=convert_category(x.category),
        ) for x in objs
    ]
    return data
