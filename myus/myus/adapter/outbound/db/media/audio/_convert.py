from django_ulid.models import ulid
from myus.db.models.media import Audio, Hires
from myus.domain.category.data import CategoryData
from myus.domain.channel.data import ChannelData, ChannelOwnerData
from myus.domain.hashtag.data import HashtagData
from myus.domain.media.audio.data import AudioData, HiresData
from myus.utils.enum.media import EncodeStatus


def convert_data(obj: Audio, hashtags: list[HashtagData]) -> AudioData:
    assert hasattr(obj, "like_count"), "like_count is required"
    return AudioData(
        id=obj.id,
        ulid=obj.ulid,
        title=obj.title,
        content=obj.content,
        lyric=obj.lyric,
        thumbnail=obj.thumbnail.name or "",
        audio=obj.audio.name or "",
        gain=obj.gain,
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
        hires=hires_data(obj.hires) if hasattr(obj, "hires") else None,
    )


def hires_data(obj: Hires) -> HiresData:
    return HiresData(
        id=obj.id,
        file=obj.file.name or "",
        sample_rate=obj.sample_rate,
        bit_depth=obj.bit_depth,
    )


def marshal_data(data: AudioData) -> Audio:
    return Audio(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        channel_id=data.channel.id,
        category_id=data.category.id,
        title=data.title,
        content=data.content,
        lyric=data.lyric,
        thumbnail=data.thumbnail,
        audio=data.audio,
        gain=data.gain,
        encode_status=data.encode_status,
        view_count=data.view_count,
        is_limited=data.is_limited,
        is_published=data.is_published,
        published_at=data.published_at,
    )


def marshal_hires_data(data: HiresData, audio_id: int) -> Hires:
    return Hires(
        id=data.id if data.id != 0 else None,
        audio_id=audio_id,
        file=data.file,
        sample_rate=data.sample_rate,
        bit_depth=data.bit_depth,
    )
