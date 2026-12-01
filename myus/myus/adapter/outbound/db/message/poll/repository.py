from django.db import transaction
from django.db.models import Q
from django.db.models.query import QuerySet
from myus.db.models.interaction import MessagePoll, MessagePollOption
from myus.domain.message.poll.data import MessagePollData
from myus.domain.message.poll.interface import FilterOption, MessagePollInterface, PageOption, SortOption
from myus.domain.message.poll.validation import validate
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data, marshal_option
from ...common import get_save_new_ids, page_queryset, sort_ids


MESSAGE_POLL_FIELDS = ["is_closed"]


class MessagePollRepository(MessagePollInterface):
    def queryset(self) -> QuerySet[MessagePoll]:
        return MessagePoll.objects.prefetch_related("option")

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if len(filter.message_ids) > 0:
            q_list.append(Q(message_id__in=filter.message_ids))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = MessagePoll.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[MessagePollData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[MessagePollData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        with transaction.atomic():
            models = [marshal_data(o) for o in objs]
            new_ids = get_save_new_ids(models, MESSAGE_POLL_FIELDS)
            new_objs = [o for o in objs if o.id == 0]
            options = [marshal_option(poll_id, option) for poll_id, obj in zip(new_ids, new_objs) for option in obj.options]
            MessagePollOption.objects.bulk_create(options)

        return Result.ok(new_ids)
