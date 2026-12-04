from django.db import transaction
from django.db.models import Count, Q
from django.db.models.query import QuerySet
from myus.db.models.interaction import Message, MessagePollOption
from myus.domain.message.data import MessageData
from myus.domain.message.interface import FilterOption, MessageInterface, PageOption, SortOption
from myus.domain.message.validation import validate
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data, marshal_option, marshal_poll
from ..common import get_save_new_ids, page_queryset, sort_ids


MESSAGE_FIELDS = ["author_id", "parent_id", "chat_id", "text", "updated_at"]
MESSAGE_POLL_FIELDS = ["is_closed"]


class MessageRepository(MessageInterface):
    def queryset(self) -> QuerySet[Message]:
        qs: QuerySet[Message] = Message.objects.select_related("author", "chat", "poll").prefetch_related("poll__option").annotate(reply_count=Count("reply"))
        return qs

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if filter.chat_id:
            q_list.append(Q(chat_id=filter.chat_id))
        if len(filter.chat_ids) > 0:
            q_list.append(Q(chat_id__in=filter.chat_ids))
        if filter.message_ulid:
            q_list.append(Q(ulid=filter.message_ulid))
        if len(filter.message_ulids) > 0:
            q_list.append(Q(ulid__in=filter.message_ulids))
        if filter.parent_ulid:
            q_list.append(Q(parent__ulid=filter.parent_ulid))
        if filter.author_id:
            q_list.append(Q(author_id=filter.author_id))
        if filter.is_parent is True:
            q_list.append(Q(parent__isnull=True))
        elif filter.is_parent is False:
            q_list.append(Q(parent__isnull=False))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = Message.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[MessageData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[MessageData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        errors = [ret.err_value.message for obj in objs if (ret := validate(obj)).is_err]
        if len(errors) > 0:
            return Result.err(FatalError(f"Invalid Data: {errors}"))

        models = [marshal_data(o) for o in objs]

        with transaction.atomic():
            new_ids = get_save_new_ids(models, MESSAGE_FIELDS)
            polls = [(obj.poll, marshal_poll(model.id, obj.poll)) for obj, model in zip(objs, models) if obj.poll is not None]
            get_save_new_ids([poll_model for _, poll_model in polls], MESSAGE_POLL_FIELDS)
            MessagePollOption.objects.bulk_create([
                marshal_option(poll_model.id, option)
                for poll, poll_model in polls if poll.id == 0
                for option in poll.options
            ])

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        Message.objects.filter(id__in=ids).delete()
        return Result.ok(None)
