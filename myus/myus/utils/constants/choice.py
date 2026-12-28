from ..enum.advertise import AdType, AdStatus, AdFormat, AdLogType, AdLogSource, AdGender
from ..enum.ai import AiProvider
from ..enum.analytics import AnalyticsObjectType, AnalyticsMetric, AnalyticsSource, AnalyticsAiTarget
from ..enum.es import ProjectorName
from ..enum.i18n import Country, Currency
from ..enum.like import LikeObjectType
from ..enum.media import EncodeStatus, LiveStopReason, MediaType, VideoType
from ..enum.message import ReactionEmoji
from ..enum.notification import SoundMode
from ..enum.payment import PaymentProvider, ProductType, ProductStatus, PriceType, PriceInterval, SubscriptionStatus, PaymentStatus, LedgerEntryType, PayoutStatus, WebhookEventType
from ..enum.user import GenderType, PlanName, BarColor, AudioBarColor, PlayerColor


GENDER_CHOICES = ((GenderType.MALE, "男性"), (GenderType.FEMALE, "女性"), (GenderType.SECRET, "秘密"))
AD_TYPE_CHOICES = ((AdType.ALL, "全体"), (AdType.ONE, "個別"))
AD_FORMAT_CHOICES = ((AdFormat.IMAGE, "画像だけ"), (AdFormat.VIDEO, "動画"))
AD_GENDER_CHOICES = ((AdGender.ALL, "すべて"), (AdGender.MALE, "男性"), (AdGender.FEMALE, "女性"))
AD_STATUS_CHOICES = ((AdStatus.PENDING, "支払い待ち"), (AdStatus.ACTIVE, "支払い済み"), (AdStatus.CANCELED, "キャンセル済み"))
AD_LOG_TYPE_CHOICES = [(t, t) for t in AdLogType]
AD_LOG_SOURCE_CHOICES = [(s, s) for s in AdLogSource]

PLAN_CHOICES = [(p, p) for p in PlanName]
BAR_COLOR_CHOICES = [(c, c) for c in BarColor]
AUDIO_BAR_COLOR_CHOICES = [(c, c) for c in AudioBarColor]
PLAYER_COLOR_CHOICES = [(c, c) for c in PlayerColor]
AI_PROVIDER_CHOICES = [(p, p) for p in AiProvider]
CURRENCY_CHOICES = [(c, c) for c in Currency]
COUNTRY_CHOICES = [(c, c) for c in Country]
ENCODE_STATUS_CHOICES = [(s, s) for s in EncodeStatus]
MEDIA_TYPE_CHOICES = [(t, t) for t in MediaType]
VIDEO_TYPE_CHOICES = [(t, t) for t in VideoType]
LIVE_STOP_REASON_CHOICES = [(r, r) for r in LiveStopReason]
LIKE_OBJECT_TYPE_CHOICES = [(t, t) for t in LikeObjectType]
REACTION_EMOJI_CHOICES = [(e, e) for e in ReactionEmoji]
SOUND_MODE_CHOICES = [(s, s) for s in SoundMode]
PROVIDER_CHOICES = [(p, p) for p in PaymentProvider]
PROJECTOR_CHOICES = [(p, p) for p in ProjectorName]
PRODUCT_TYPE_CHOICES = [(t, t) for t in ProductType]
PRODUCT_STATUS_CHOICES = [(s, s) for s in ProductStatus]
PRICE_TYPE_CHOICES = [(t, t) for t in PriceType]
PRICE_INTERVAL_CHOICES = [(i, i) for i in PriceInterval]
PAYMENT_STATUS_CHOICES = [(s, s) for s in PaymentStatus]
LEDGER_ENTRY_TYPE_CHOICES = [(t, t) for t in LedgerEntryType]
PAYOUT_STATUS_CHOICES = [(s, s) for s in PayoutStatus]
SUBSCRIPTION_STATUS_CHOICES = [(s, s) for s in SubscriptionStatus]
WEBHOOK_EVENT_TYPE_CHOICES = [(t, t) for t in WebhookEventType]
ANALYTICS_OBJECT_TYPE_CHOICES = [(t, t) for t in AnalyticsObjectType]
ANALYTICS_METRIC_CHOICES = [(m, m) for m in AnalyticsMetric]
ANALYTICS_SOURCE_CHOICES = [(s, s) for s in AnalyticsSource]
ANALYTICS_AI_TARGET_CHOICES = [(t, t) for t in AnalyticsAiTarget]
