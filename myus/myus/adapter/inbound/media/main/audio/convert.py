from myus.domain.media.audio.data import AudioData, HiresData
from .schema import HiresOut, AudioOut
from ...metadata.category.convert import convert_category
from ....channel.convert import convert_channel


def convert_audios(objs: list[AudioData], is_owner: bool = False, unlocked: frozenset[str] = frozenset()) -> list[AudioOut]:
    data = [
        AudioOut(
            ulid=x.ulid,
            title=x.title,
            content=x.content,
            lyric=x.lyric if is_owner or not x.is_limited or x.ulid in unlocked else "",
            thumbnail=x.thumbnail,
            audio=x.audio if is_owner or not x.is_limited or x.ulid in unlocked else "",
            gain=x.gain,
            encode_status=x.encode_status,
            view_count=x.view_count,
            like_count=x.like_count,
            is_limited=x.is_limited,
            is_published=x.is_published,
            published_at=x.published_at,
            created_at=x.created_at,
            updated_at=x.updated_at,
            channel=convert_channel(x.channel),
            category=convert_category(x.category),
            hires=None,
            product=None,
        ) for x in objs
    ]
    return data


def convert_hires(hires: HiresData | None) -> HiresOut | None:
    if hires is None:
        return None

    return HiresOut(sample_rate=hires.sample_rate, bit_depth=hires.bit_depth)
