from django_ulid.models import ulid
from myus.db.models.metadata import Hashtag
from myus.domain.hashtag.data import HashtagData


def convert_data(obj: Hashtag) -> HashtagData:
    return HashtagData(
        id=obj.id,
        ulid=obj.ulid,
        name=obj.name,
    )


def marshal_data(data: HashtagData) -> Hashtag:
    return Hashtag(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        name=data.name,
    )
