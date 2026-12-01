from myus.db.models.metadata import MediaRelation
from myus.domain.relation.data import RelationData
from myus.utils.enum.media import MediaType


def convert_data(obj: MediaRelation) -> RelationData:
    return RelationData(
        id=obj.id,
        parent_id=obj.parent_id,
        child_id=obj.child_id,
        parent_type=MediaType(obj.parent_type),
        child_type=MediaType(obj.child_type),
    )


def marshal_data(data: RelationData) -> MediaRelation:
    return MediaRelation(
        id=data.id if data.id != 0 else None,
        parent_type=data.parent_type,
        parent_id=data.parent_id,
        child_type=data.child_type,
        child_id=data.child_id,
    )
