from django_ulid.models import ulid
from myus.db.models.interaction import Comment
from myus.domain.comment.data import CommentData


def convert_data(obj: Comment) -> CommentData:
    assert hasattr(obj, "like_count"), "like_count is required"
    return CommentData(
        id=obj.id,
        ulid=obj.ulid,
        author_id=obj.author_id,
        parent_id=obj.parent_id,
        type_no=obj.type_no,
        type_name=obj.type_name,
        object_id=obj.object_id,
        text=obj.text,
        like_count=obj.like_count,
        pinned_at=obj.pinned_at,
        deleted_at=obj.deleted_at,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
    )


def marshal_data(data: CommentData) -> Comment:
    obj = Comment(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        author_id=data.author_id,
        parent_id=data.parent_id,
        object_id=data.object_id,
        type_no=data.type_no,
        type_name=data.type_name,
        text=data.text,
        pinned_at=data.pinned_at,
        deleted_at=data.deleted_at,
    )
    return obj
