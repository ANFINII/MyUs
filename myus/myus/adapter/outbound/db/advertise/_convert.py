from django_ulid.models import ulid
from myus.db.models.common import Advertise
from myus.domain.advertise.data import AdvertiseData
from myus.domain.payment.data import Money
from myus.utils.enum.advertise import AdvertiseType, AdvertiseStatus, AdvertiseFormat
from myus.utils.enum.i18n import Currency, Region


def convert_data(obj: Advertise) -> AdvertiseData:
    return AdvertiseData(
        id=obj.id,
        ulid=obj.ulid,
        author_id=obj.author_id,
        transaction_id=obj.transaction_id,
        title=obj.title,
        url=obj.url,
        content=obj.content,
        image=obj.image.name or "",
        video=obj.video.name or "",
        view_count=obj.view_count,
        impression=obj.impression,
        weeks=obj.weeks,
        price=Money(amount=obj.price, currency=Currency(obj.currency)),
        type=AdvertiseType(obj.type),
        status=AdvertiseStatus(obj.status),
        format=AdvertiseFormat(obj.format),
        is_published=obj.is_published,
        ends_on=obj.ends_on,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        regions=[Region(r) for r in obj.regions],
    )


def marshal_data(data: AdvertiseData) -> Advertise:
    return Advertise(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        author_id=data.author_id,
        transaction_id=data.transaction_id,
        title=data.title,
        url=data.url,
        content=data.content,
        image=data.image,
        video=data.video,
        view_count=data.view_count,
        impression=data.impression,
        type=data.type,
        status=data.status,
        format=data.format,
        weeks=data.weeks,
        price=data.price.amount,
        currency=data.price.currency,
        regions=[r.value for r in data.regions],
        is_published=data.is_published,
        ends_on=data.ends_on,
    )
