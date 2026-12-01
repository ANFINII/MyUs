from myus.domain.media.picture.data import PictureData, PictureImageData
from myus.domain.media.picture.interface import PictureInterface
from myus.injectors.container import injector
from myus.utils.common.result import FatalError, Result
from myus.utils.constants.upload import PictureUploadData


@Result.shield_exception()
def create_picture_data(data: PictureData) -> Result[int, FatalError]:
    repo = injector.get(PictureInterface)
    ids_ret = repo.bulk_save([data])
    if ids_ret.is_err:
        return Result.err(ids_ret.err_value)

    new_ids = ids_ret.ok_value
    assert len(new_ids) == 1, "作成に失敗しました"

    return Result.ok(new_ids[0])


def convert_picture_upload(data: PictureUploadData) -> PictureImageData:
    return PictureImageData(
        id=0,
        image=data.image,
        format=data.format,
        width=data.width,
        height=data.height,
    )
