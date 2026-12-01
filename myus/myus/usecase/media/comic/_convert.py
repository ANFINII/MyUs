from myus.domain.media.comic.data import ComicData
from myus.domain.media.comic.interface import ComicInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result


@Result.shield_exception()
def create_comic_data(data: ComicData) -> Result[int, FatalError]:
    repo = injector.get(ComicInterface)
    ids_ret = repo.bulk_save([data])
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    new_ids = ids_ret.ok_value
    assert len(new_ids) == 1, "作成に失敗しました"

    return Result.ok(new_ids[0])
