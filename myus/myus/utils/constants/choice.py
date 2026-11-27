from ..enum.advertise import AdsType, AdsStatus, AdsFormat
from ..enum.es import ProjectorName
from ..enum.i18n import Country, Currency
from ..enum.media import EncodeStatus, MediaType
from ..enum.payment import PaymentProvider, ProductType, SubscriptionStatus, PaymentStatus, LedgerEntryType, PayoutStatus, WebhookEventType
from ..enum.user import GenderType, PlanName, BarColor, PlayerColor


GENDER_CHOICES = ((GenderType.MALE, "男性"), (GenderType.FEMALE, "女性"), (GenderType.SECRET, "秘密"))
ADS_TYPE_CHOICES = ((AdsType.ALL, "全体"), (AdsType.ONE, "個別"))
ADS_STATUS_CHOICES = ((AdsStatus.PENDING, "支払い待ち"), (AdsStatus.ACTIVE, "支払い済み"), (AdsStatus.CANCELED, "キャンセル済み"))
ADS_FORMAT_CHOICES = ((AdsFormat.IMAGE, "画像だけ"), (AdsFormat.VIDEO, "動画"))

PLAN_CHOICES = [(p, p) for p in PlanName]
BAR_COLOR_CHOICES = [(c, c) for c in BarColor]
PLAYER_COLOR_CHOICES = [(c, c) for c in PlayerColor]
CURRENCY_CHOICES = [(c, c) for c in Currency]
COUNTRY_CHOICES = [(c, c) for c in Country]
ENCODE_STATUS_CHOICES = [(s, s) for s in EncodeStatus]
MEDIA_TYPE_CHOICES = [(t, t) for t in MediaType]
PROVIDER_CHOICES = [(p, p) for p in PaymentProvider]
PROJECTOR_CHOICES = [(p, p) for p in ProjectorName]
PRODUCT_TYPE_CHOICES = [(t, t) for t in ProductType]
PAYMENT_STATUS_CHOICES = [(s, s) for s in PaymentStatus]
LEDGER_ENTRY_TYPE_CHOICES = [(t, t) for t in LedgerEntryType]
PAYOUT_STATUS_CHOICES = [(s, s) for s in PayoutStatus]
SUBSCRIPTION_STATUS_CHOICES = [(s, s) for s in SubscriptionStatus]
WEBHOOK_EVENT_TYPE_CHOICES = [(t, t) for t in WebhookEventType]
