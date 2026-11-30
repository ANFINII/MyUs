from myus.domain.hashtag.data import HashtagData
from .schema import HashtagOut


def convert_hashtags(objs: list[HashtagData]) -> list[HashtagOut]:
    return [HashtagOut(ulid=x.ulid, name=x.name) for x in objs]
