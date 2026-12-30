from myus.usecase.media.dto import RankingDTO
from .schema import RankingOut
from ..channel.convert import convert_channel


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
