from myus.usecase.media.dto import MediaFilterDTO, RankingDTO
from .schema import RankingOut
from ..channel.convert import convert_channel
from ..common.schema import SearchIn


def convert_media_filter(input: SearchIn, user_id: int | None) -> MediaFilterDTO:
    return MediaFilterDTO(
        subscriber_id=user_id if input.is_subscribed and user_id is not None else 0,
        category_ulid=input.category,
        period=input.period,
        is_paid=input.is_paid,
        is_limited=input.is_limited,
    )


def convert_rankings(objs: list[RankingDTO]) -> list[RankingOut]:
    data = [RankingOut(
        media_type=obj.media_type,
        ulid=obj.ulid,
        title=obj.title,
        thumbnail=obj.thumbnail,
        purchase_count=obj.purchase_count,
        channel=convert_channel(obj.channel),
    ) for obj in objs]
    return data
