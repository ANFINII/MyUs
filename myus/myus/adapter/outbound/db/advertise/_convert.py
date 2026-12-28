from django_ulid.models import ulid
from myus.db.models.advertise import Advertise
from myus.domain.advertise.data import AdvertiseData
from myus.domain.payment.data import MoneyData
from myus.utils.enum.advertise import AdType, AdStatus, AdFormat, AdGender
from myus.utils.enum.i18n import Currency, Region
from myus.utils.enum.user import AgeGroup


def convert_data(obj: Advertise) -> AdvertiseData:
    return AdvertiseData(
        id=obj.id,
        ulid=obj.ulid,
        author_id=obj.author_id,
        transaction_id=obj.transaction_id or 0,
        title=obj.title,
        url=obj.url,
        content=obj.content,
        image=obj.image.name or "",
        video=obj.video.name or "",
        type=AdType(obj.type),
        format=AdFormat(obj.format),
        gender=AdGender(obj.gender),
        status=AdStatus(obj.status),
        price=MoneyData(amount=obj.price, currency=Currency(obj.currency)),
        weeks=obj.weeks,
        play_amount=obj.play_amount,
        click_amount=obj.click_amount,
        impression=obj.impression,
        view_count=obj.view_count,
        is_published=obj.is_published,
        ends_on=obj.ends_on,
        deleted_at=obj.deleted_at,
        created_at=obj.created_at,
        updated_at=obj.updated_at,
        regions=[Region(r) for r in obj.regions],
        ages=[AgeGroup(a) for a in obj.ages],
    )


def marshal_data(data: AdvertiseData) -> Advertise:
    return Advertise(
        id=data.id if data.id != 0 else None,
        ulid=data.ulid if data.ulid else ulid.new(),
        author_id=data.author_id,
        transaction_id=data.transaction_id if data.transaction_id != 0 else None,
        title=data.title,
        url=data.url,
        content=data.content,
        image=data.image,
        video=data.video,
        type=data.type,
        format=data.format,
        gender=data.gender.value,
        status=data.status,
        currency=data.price.currency,
        price=data.price.amount,
        weeks=data.weeks,
        play_amount=data.play_amount,
        click_amount=data.click_amount,
        impression=data.impression,
        view_count=data.view_count,
        is_published=data.is_published,
        regions=[r.value for r in data.regions],
        ages=[a.value for a in data.ages],
        ends_on=data.ends_on,
        deleted_at=data.deleted_at,
    )
