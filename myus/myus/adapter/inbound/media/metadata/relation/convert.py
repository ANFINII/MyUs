from myus.usecase.media.metadata.relation.dto import RelationItemDTO
from .schema import RelationItemOut


def convert_relation_items(objs: list[RelationItemDTO]) -> list[RelationItemOut]:
    data = [RelationItemOut(media_type=x.media_type, ulid=x.ulid, title=x.title) for x in objs]
    return data
