from django_ulid.models import ulid
from myus.db.models.interaction import Quip
from myus.domain.quip.data import QuipData


def convert_data(obj: Quip) -> QuipData:
    assert hasattr(obj, "like_count"), "like_count is required"
    return QuipData(
        id=obj.id,
        ulid=obj.ulid,
        author_id=obj.author_id,
        channel_id=obj.channel_id,
        parent_id=obj.parent_id,
        text=obj.text,
        like_count=obj.like_count,
        deleted_at=obj.deleted_at,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
    )


def marshal_data(data: QuipData) -> Quip:
    obj = Quip(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        author_id=data.author_id,
        channel_id=data.channel_id,
        parent_id=data.parent_id,
        text=data.text,
        deleted_at=data.deleted_at,
    )
    return obj
