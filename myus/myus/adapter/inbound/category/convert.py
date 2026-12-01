from myus.domain.category.data import CategoryData
from .schema import CategoryOut


def convert_category(obj: CategoryData) -> CategoryOut:
    return CategoryOut(ulid=obj.ulid, jp_name=obj.jp_name, en_name=obj.en_name)
