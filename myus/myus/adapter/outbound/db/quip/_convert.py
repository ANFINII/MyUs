from django_ulid.models import ulid
from myus.db.models.interaction import Quip, QuipHashtag, QuipImage, QuipNote
from myus.domain.hashtag.data import HashtagData
from myus.domain.quip.data import QuipData, QuipImageData, QuipNoteData


def convert_data(obj: Quip) -> QuipData:
    assert hasattr(obj, "like_count"), "like_count is required"
    assert hasattr(obj, "repost_count"), "repost_count is required"
    assert hasattr(obj, "reply_count"), "reply_count is required"
    return QuipData(
        id=obj.id,
        ulid=obj.ulid,
        author_id=obj.author_id,
        channel_id=obj.channel_id,
        parent_id=obj.parent_id,
        text=obj.text,
        like_count=obj.like_count,
        repost_count=obj.repost_count,
        reply_count=obj.reply_count,
        edited_at=obj.edited_at,
        deleted_at=obj.deleted_at,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        images=[image_data(i) for i in obj.images.all()],
        notes=[note_data(n) for n in obj.notes.all()],
        hashtags=[hashtag_data(h) for h in obj.hashtags.all()],
    )


def image_data(obj: QuipImage) -> QuipImageData:
    return QuipImageData(
        id=obj.id,
        image=obj.image.name or "",
        format=obj.format,
        width=obj.width,
        height=obj.height,
    )


def note_data(obj: QuipNote) -> QuipNoteData:
    return QuipNoteData(
        id=obj.id,
        ulid=obj.ulid,
        text=obj.text,
        created_at=obj.created_at,
    )


def hashtag_data(obj: QuipHashtag) -> HashtagData:
    return HashtagData(
        id=obj.hashtag.id,
        ulid=obj.hashtag.ulid,
        name=obj.hashtag.name,
    )


def marshal_data(data: QuipData) -> Quip:
    obj = Quip(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        author_id=data.author_id,
        channel_id=data.channel_id,
        parent_id=data.parent_id,
        text=data.text,
        edited_at=data.edited_at,
        deleted_at=data.deleted_at,
    )
    return obj


def marshal_image_data(data: QuipImageData, quip_id: int, sequence: int) -> QuipImage:
    return QuipImage(
        id=data.id if data.id != 0 else None,
        quip_id=quip_id,
        image=data.image,
        format=data.format,
        width=data.width,
        height=data.height,
        sequence=sequence,
    )


def marshal_note_data(data: QuipNoteData, quip_id: int, sequence: int) -> QuipNote:
    return QuipNote(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        quip_id=quip_id,
        text=data.text,
        sequence=sequence,
    )


def marshal_hashtag_data(data: HashtagData, quip_id: int, sequence: int) -> QuipHashtag:
    return QuipHashtag(
        quip_id=quip_id,
        hashtag_id=data.id,
        sequence=sequence,
    )
