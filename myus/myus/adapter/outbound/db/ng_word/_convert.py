from myus.db.models.moderation import NgWord
from myus.domain.ng_word.data import NgWordData


def convert_data(obj: NgWord) -> NgWordData:
    return NgWordData(id=obj.id, word=obj.word)
