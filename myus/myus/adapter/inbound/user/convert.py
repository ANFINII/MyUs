from myus.usecase.user.dto import AuthorDTO, MediaUserDTO
from .schema import AuthorOut, MediaUserOut


def convert_author(obj: AuthorDTO) -> AuthorOut:
    data = AuthorOut(
        avatar=obj.avatar,
        ulid=obj.ulid,
        nickname=obj.nickname,
        follower_count=obj.follower_count,
    )
    return data


def convert_media_user(obj: MediaUserDTO) -> MediaUserOut:
    return MediaUserOut(is_like=obj.is_like, is_subscribe=obj.is_subscribe, is_member=obj.is_member)
