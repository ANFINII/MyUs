from myus.domain.advertise.data import AdvertiseData
from myus.usecase.user.dto import AuthorDTO
from .schema import AdvertiseOut
from ..payment.schema import MoneyOut
from ..user.convert import convert_author


def convert_advertises(objs: list[AdvertiseData], author_map: dict[int, AuthorDTO]) -> list[AdvertiseOut]:
    return [
        AdvertiseOut(
            ulid=o.ulid,
            title=o.title,
            url=o.url,
            content=o.content,
            image=o.image,
            video=o.video,
            type=o.type,
            format=o.format,
            gender=o.gender,
            status=o.status,
            price=MoneyOut(amount=o.price.amount, currency=o.price.currency),
            weeks=o.weeks,
            play_amount=o.play_amount,
            click_amount=o.click_amount,
            impression=o.impression,
            view_count=o.view_count,
            is_published=o.is_published,
            ends_on=o.ends_on,
            created_at=o.created_at,
            updated_at=o.updated_at,
            regions=o.regions,
            ages=o.ages,
            author=convert_author(author_map[o.author_id]) if o.author_id in author_map else None,
        )
        for o in objs
    ]
