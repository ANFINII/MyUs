from myus.domain.media.common import FilterOption as MediaFilterOption, PageOption as MediaPageOption, SortOption as MediaSortOption
from myus.domain.relation.data import RelationData
from myus.domain.relation.interface import FilterOption, PageOption, RelationInterface, SortOption
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import MediaType
from myus.utils.enum.payment import ProductType
from .dto import RelationItemDTO
from ...collection.series.convert import MediaDataType, get_published_media_data
from ...common import get_media_repository
from ....product.convert import get_products_data


@Result.shield_exception()
def get_relations_data(filter: FilterOption) -> Result[list[RelationData], FatalError]:
    repo = injector.get(RelationInterface)
    ids_ret = repo.get_ids(filter, SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs)


@Result.shield_exception()
def get_relation_media_data(media_type: MediaType, ulid: str, is_published: bool | None) -> Result[MediaDataType | None, FatalError]:
    repo = get_media_repository(media_type)
    ids_ret = repo.get_ids(MediaFilterOption(ulid=ulid, is_published=is_published), MediaSortOption(), MediaPageOption(limit=1))
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    objs_ret = repo.bulk_get(ids)
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    return Result.ok(objs[0] if len(objs) > 0 else None)


@Result.shield_exception()
def get_paid_chat_ids_data(chat_ids: list[int]) -> Result[set[int], FatalError]:
    products_ret = get_products_data(ProductType.CHAT, chat_ids)
    if products_ret.is_err:
        return Result.err(products_ret.err_value)

    products = products_ret.ok_value
    return Result.ok({p.items[0].object_id for p in products})


@Result.shield_exception()
def get_relation_medias_data(media_type: MediaType, media_ids: list[int]) -> Result[list[MediaDataType], FatalError]:
    medias_ret = get_published_media_data(media_type, media_ids)
    if medias_ret.is_err:
        return Result.err(medias_ret.err_value)

    medias = medias_ret.ok_value
    if media_type != MediaType.CHAT:
        return Result.ok(medias)

    paid_ret = get_paid_chat_ids_data([m.id for m in medias])
    if paid_ret.is_err:
        return Result.err(paid_ret.err_value)

    paid_ids = paid_ret.ok_value
    return Result.ok([m for m in medias if m.id not in paid_ids])


@Result.shield_exception()
def get_parents_data(child_type: MediaType, child_id: int) -> Result[list[RelationItemDTO], FatalError]:
    objs_ret = get_relations_data(FilterOption(child_type=child_type, child_ids=[child_id]))
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = sorted(objs_ret.ok_value, key=lambda r: r.id)
    items: dict[tuple[MediaType, int], RelationItemDTO] = {}
    for media_type in MediaType:
        medias_ret = get_relation_medias_data(media_type, [r.parent_id for r in objs if r.parent_type == media_type])
        if medias_ret.is_err:
            return Result.err(medias_ret.err_value)

        medias = medias_ret.ok_value
        items.update({(media_type, m.id): RelationItemDTO(media_type=media_type, ulid=m.ulid, title=m.title) for m in medias})

    data = [items[key] for r in objs if (key := (r.parent_type, r.parent_id)) in items]
    return Result.ok(data)


@Result.shield_exception()
def get_parent_titles_data(owner_id: int, child_type: MediaType, child_ids: list[int]) -> Result[dict[int, str], FatalError]:
    objs_ret = get_relations_data(FilterOption(child_type=child_type, child_ids=child_ids))
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    titles: dict[tuple[MediaType, int], str] = {}
    for media_type in MediaType:
        medias_ret = get_relation_medias_data(media_type, [r.parent_id for r in objs if r.parent_type == media_type])
        if medias_ret.is_err:
            return Result.err(medias_ret.err_value)

        medias = medias_ret.ok_value
        titles.update({(media_type, m.id): m.title for m in medias if m.channel.owner.id == owner_id})

    data: dict[int, str] = {}
    for r in objs:
        title = titles.get((r.parent_type, r.parent_id))
        if title is not None:
            data.setdefault(r.child_id, title)
    return Result.ok(data)

@Result.shield_exception()
def get_children_ids_data(parent_type: MediaType, parent_id: int) -> Result[dict[MediaType, list[int]], FatalError]:
    objs_ret = get_relations_data(FilterOption(parent_type=parent_type, parent_ids=[parent_id]))
    if objs_ret.is_err:
        return Result.err(objs_ret.err_value)

    objs = objs_ret.ok_value
    data: dict[MediaType, list[int]] = {}
    for media_type in MediaType:
        medias_ret = get_relation_medias_data(media_type, [r.child_id for r in objs if r.child_type == media_type])
        if medias_ret.is_err:
            return Result.err(medias_ret.err_value)

        medias = medias_ret.ok_value
        data[media_type] = [m.id for m in medias]

    return Result.ok(data)


@Result.shield_exception()
def save_relation_data(delete_ids: list[int], objs: list[RelationData]) -> Result[None, FatalError]:
    repo = injector.get(RelationInterface)
    delete_ret = repo.bulk_delete(delete_ids)
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    save_ret = repo.bulk_save(objs)
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def delete_media_relation_data(media_type: MediaType, media_ids: list[int]) -> Result[None, FatalError]:
    if len(media_ids) == 0:
        return Result.ok(None)

    parents_ret = get_relations_data(FilterOption(parent_type=media_type, parent_ids=media_ids))
    if parents_ret.is_err:
        return Result.err(parents_ret.err_value)

    children_ret = get_relations_data(FilterOption(child_type=media_type, child_ids=media_ids))
    if children_ret.is_err:
        return Result.err(children_ret.err_value)

    parents = parents_ret.ok_value
    children = children_ret.ok_value
    repo = injector.get(RelationInterface)
    delete_ret = repo.bulk_delete([r.id for r in parents + children])
    if delete_ret.is_err:
        return Result.err(delete_ret.err_value)

    return Result.ok(None)
