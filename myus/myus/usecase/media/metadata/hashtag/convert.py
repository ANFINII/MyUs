from dataclasses import replace
from typing import assert_never
from myus.domain.hashtag.data import HashtagData
from myus.domain.hashtag.interface import FilterOption as HashtagFilterOption, HashtagInterface, PageOption as HashtagPageOption, SortOption as HashtagSortOption
from myus.domain.media.audio.data import AudioData
from myus.domain.media.audio.interface import AudioInterface
from myus.domain.media.blog.data import BlogData
from myus.domain.media.blog.interface import BlogInterface
from myus.domain.media.chat.data import ChatData
from myus.domain.media.chat.interface import ChatInterface
from myus.domain.media.comic.data import ComicData
from myus.domain.media.comic.interface import ComicInterface
from myus.domain.media.picture.data import PictureData
from myus.domain.media.picture.interface import PictureInterface
from myus.domain.media.video.data import VideoData
from myus.domain.media.video.interface import VideoInterface
from myus.domain.ng_word.interface import FilterOption, NgWordInterface, PageOption, SortOption
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from ...collection.series.convert import MediaDataType


@Result.shield_exception()
def save_new_hashtags_data(objs: list[HashtagData]) -> Result[list[HashtagData], FatalError]:
    repo = injector.get(HashtagInterface)
    names = [o.name for o in objs if o.id == 0]
    name_map: dict[str, HashtagData] = {}
    if len(names) > 0:
        ids_ret = repo.get_ids(HashtagFilterOption(names=names), HashtagSortOption(), HashtagPageOption())
        if ids_ret.is_err:
            return Result.err(ids_ret.err_value)

        ids = ids_ret.ok_value
        existing_ret = repo.bulk_get(ids)
        if existing_ret.is_err:
            return Result.err(existing_ret.err_value)

        existing = existing_ret.ok_value
        name_map = {h.name: h for h in existing}

    new_ids_ret = repo.bulk_save([o for o in objs if o.id == 0 and o.name not in name_map])
    if new_ids_ret.is_err:
        return Result.err(new_ids_ret.err_value)

    new_ids = new_ids_ret.ok_value
    created_ret = repo.bulk_get(new_ids)
    if created_ret.is_err:
        return Result.err(created_ret.err_value)

    created = created_ret.ok_value
    name_map |= {h.name: h for h in created}
    return Result.ok([o if o.id != 0 else name_map[o.name] for o in objs])


@Result.shield_exception()
def save_hashtag_data(media: MediaDataType, objs: list[HashtagData]) -> Result[list[HashtagData], FatalError]:
    hashtags_ret = save_new_hashtags_data(objs)
    if hashtags_ret.is_err:
        return Result.err(hashtags_ret.err_value)

    hashtags = hashtags_ret.ok_value
    save_ret = save_media_data(replace(media, hashtags=hashtags))
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(hashtags)


@Result.shield_exception()
def save_media_data(media: MediaDataType) -> Result[list[int], FatalError]:
    match media:
        case VideoData():
            return injector.get(VideoInterface).bulk_save([media])
        case AudioData():
            return injector.get(AudioInterface).bulk_save([media])
        case BlogData():
            return injector.get(BlogInterface).bulk_save([media])
        case ComicData():
            return injector.get(ComicInterface).bulk_save([media])
        case PictureData():
            return injector.get(PictureInterface).bulk_save([media])
        case ChatData():
            return injector.get(ChatInterface).bulk_save([media])
        case _:
            assert_never(media)


@Result.shield_exception()
def get_ng_words_data() -> Result[list[str], FatalError]:
    repo = injector.get(NgWordInterface)
    ids_ret = repo.get_ids(FilterOption(), SortOption(), PageOption())
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    ids = ids_ret.ok_value
    ng_words_ret = repo.bulk_get(ids)
    if ng_words_ret.is_err:
        return Result.err(ng_words_ret.err_value)

    ng_words = ng_words_ret.ok_value
    return Result.ok([n.word for n in ng_words])


def has_ng_word(name: str, ng_words: list[str]) -> bool:
    return any(ng in name for ng in ng_words)


def normalize_name(name: str) -> str:
    return name.strip().lstrip("#").lower()
