from myus.db.models.media import VideoLive
from myus.domain.media.video.live.data import VideoLiveData
from myus.domain.media.video.live.interface import FilterOption, PageOption, SortOption, VideoLiveInterface
from myus.utils.common.result import FatalError, Result
from ._convert import convert_data, marshal_data
from ....common import get_save_new_ids, sort_ids


VIDEO_LIVE_FIELDS = ["video", "live"]


class VideoLiveRepository(VideoLiveInterface):
    @Result.shield_exception()
    def get_ids(self, filter: FilterOption, sort: SortOption, page: PageOption) -> Result[list[int], FatalError]:
        qs = VideoLive.objects.all()
        if len(filter.video_ids) > 0:
            qs = qs.filter(video_id__in=filter.video_ids)
        if len(filter.live_ids) > 0:
            qs = qs.filter(live_id__in=filter.live_ids)

        qs = qs.order_by("id" if sort.is_asc else "-id")
        if page.limit > 0:
            qs = qs[page.offset:page.offset + page.limit]
        return Result.ok(list(qs.values_list("id", flat=True)))

    @Result.shield_exception()
    def bulk_get(self, ids: list[int]) -> Result[list[VideoLiveData], FatalError]:
        if len(ids) == 0:
            return Result.ok([])

        objs = list(VideoLive.objects.filter(id__in=ids))
        return Result.ok([convert_data(obj) for obj in sort_ids(objs, ids)])

    @Result.shield_exception()
    def bulk_save(self, objs: list[VideoLiveData]) -> Result[list[int], FatalError]:
        if len(objs) == 0:
            return Result.ok([])

        return Result.ok(get_save_new_ids([marshal_data(o) for o in objs], VIDEO_LIVE_FIELDS))
