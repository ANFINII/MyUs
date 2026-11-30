from datetime import datetime
from myus.utils.common.result import Result, ValidationError
from .data import RelationData


RELATION_PARENT_MAX_COUNT = 10


def validate(obj: RelationData) -> Result[None, ValidationError]:
    if obj.parent_type == obj.child_type and obj.parent_id == obj.child_id:
        return Result.err(ValidationError("error.saveFailed"))

    return Result.ok(None)


def validate_count(objs: list[RelationData]) -> Result[None, ValidationError]:
    parents: dict[tuple[str, int], set[tuple[str, int]]] = {}
    for obj in objs:
        child_parents = parents.setdefault((obj.child_type, obj.child_id), set())
        if (obj.parent_type, obj.parent_id) in child_parents:
            return Result.err(ValidationError("error.saveFailed"))

        child_parents.add((obj.parent_type, obj.parent_id))

    if any(len(p) > RELATION_PARENT_MAX_COUNT for p in parents.values()):
        return Result.err(ValidationError("error.relationLimit"))

    return Result.ok(None)


def validate_parent(parent_created: datetime, child_created: datetime) -> Result[None, ValidationError]:
    if parent_created >= child_created:
        return Result.err(ValidationError("error.relationParentNewer"))

    return Result.ok(None)


def validate_paid(is_paid: bool) -> Result[None, ValidationError]:
    if is_paid:
        return Result.err(ValidationError("error.relationPaidChat"))

    return Result.ok(None)
