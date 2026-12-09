from myus.usecase.media.collection.series.dto import SeriesDetailDTO, SeriesDTO, SeriesItemDTO
from .schema import SeriesDetailOut, SeriesItemOut, SeriesOut
from ....channel.convert import convert_channel


def convert_series(obj: SeriesDTO) -> SeriesOut:
    data = SeriesOut(ulid=obj.ulid, media_type=obj.media_type, title=obj.title, count=obj.count, thumbnail=obj.thumbnail, updated_at=obj.updated_at)
    return data


def convert_series_items(objs: list[SeriesItemDTO]) -> list[SeriesItemOut]:
    data = [SeriesItemOut(ulid=x.ulid, title=x.title, thumbnail=x.thumbnail, view_count=x.view_count, is_published=x.is_published, published_at=x.published_at) for x in objs]
    return data


def convert_series_detail(obj: SeriesDetailDTO) -> SeriesDetailOut:
    data = SeriesDetailOut(
        ulid=obj.ulid,
        media_type=obj.media_type,
        title=obj.title,
        channel=convert_channel(obj.channel),
        items=convert_series_items(obj.items),
        candidates=convert_series_items(obj.candidates),
    )
    return data
