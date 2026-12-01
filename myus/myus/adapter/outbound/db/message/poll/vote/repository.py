from django.db.models import Q
from django.db.models.query import QuerySet
from myus.db.models.interaction import MessagePollVote
from myus.domain.message.poll.vote.data import MessagePollVoteData
from myus.domain.message.poll.vote.interface import FilterOption, MessagePollVoteInterface, PageOption, SortOption
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ....common import get_save_new_ids, page_queryset, sort_ids


MESSAGE_POLL_VOTE_FIELDS = ["option_id", "user_id"]


class MessagePollVoteRepository(MessagePollVoteInterface):
    def queryset(self) -> QuerySet[MessagePollVote]:
        return MessagePollVote.objects.all()

    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        q_list: list[Q] = []
        if len(filter.option_ids) > 0:
            q_list.append(Q(option_id__in=filter.option_ids))
        if filter.user_id:
            q_list.append(Q(user_id=filter.user_id))

        field_name = sort.sort_type.name.lower()
        order_by_key = field_name if sort.is_asc else f"-{field_name}"
        qs = MessagePollVote.objects.filter(*q_list).order_by(order_by_key)
        qs = page_queryset(qs, page)

        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[MessagePollVoteData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(self.queryset().filter(id__in=ids))
        sorted_objs = sort_ids(objs, ids)
        return Result.ok([convert_data(obj) for obj in sorted_objs])

    @Result.shield_exception()
    def bulk_save(self, objs: list[MessagePollVoteData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        models = [marshal_data(o) for o in objs]
        new_ids = get_save_new_ids(models, MESSAGE_POLL_VOTE_FIELDS)

        return Result.ok(new_ids)

    @Result.shield_exception()
    def bulk_delete(self, ids: list[int]) -> Result[None, FatalError]:
        if len(ids) == 0:
            return Result.ok(None)
        MessagePollVote.objects.filter(id__in=ids).delete()
        return Result.ok(None)
