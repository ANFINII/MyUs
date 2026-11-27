from myus.db.models.users import SearchTag
from myus.domain.search_tag.data import SearchTagData


def convert_data(obj: SearchTag) -> SearchTagData:
    return SearchTagData(
        id=obj.id,
        author_id=obj.author_id,
        name=obj.name,
        sequence=obj.sequence,
    )


def marshal_data(data: SearchTagData) -> SearchTag:
    return SearchTag(
        id=data.id if data.id != 0 else None,
        author_id=data.author_id,
        name=data.name,
        sequence=data.sequence,
    )
