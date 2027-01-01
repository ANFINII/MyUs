from datetime import date, datetime, timedelta
from typing import assert_never
from django.utils import timezone
from ..enum.advertise import AdGender
from ..enum.ai import AiBlogDesignKind, AiBlogDesignMood, AiProvider
from ..enum.analytics import AnalyticsCompareMetric, AnalyticsMetric
from ..enum.i18n import Country, Currency, Locale, Region
from ..enum.media import CommentType, CommentTypeNo, MediaPeriod, MediaType, RankingPeriod
from ..enum.payment import CheckoutError, PlanChangeError, PriceCreateError, ProductItemType, ProductType
from ..enum.user import GenderType, AgeGroup


AGE_GROUP_BOUNDS = [18, 25, 35, 45, 55]


def media_period_from(period: MediaPeriod) -> datetime:
    now = timezone.localtime()
    match period:
        case MediaPeriod.TODAY:
            return now.replace(hour=0, minute=0, second=0, microsecond=0)
        case MediaPeriod.WEEK:
            return now - timedelta(days=7)
        case MediaPeriod.MONTH:
            return now - timedelta(days=30)
        case MediaPeriod.YEAR:
            return now - timedelta(days=365)
        case _:
            assert_never(period)


def ranking_period_days(period: RankingPeriod) -> int:
    match period:
        case RankingPeriod.WEEKLY:
            return 7
        case RankingPeriod.MONTHLY:
            return 30
        case RankingPeriod.YEARLY:
            return 365
        case _:
            assert_never(period)


def locale_path(locale: Locale) -> str:
    match locale:
        case Locale.JA | Locale.ZH | Locale.KO:
            return ""
        case Locale.EN:
            return "/en"
        case _:
            assert_never(locale)


def mail_locale(locale: Locale) -> Locale:
    match locale:
        case Locale.JA | Locale.ZH | Locale.KO:
            return Locale.JA
        case Locale.EN:
            return Locale.EN
        case _:
            assert_never(locale)


def country_locale(country: Country) -> Locale:
    match country:
        case Country.JP:
            return Locale.JA
        case _:
            return Locale.EN


def country_currency(country: Country) -> Currency:
    return Currency.JPY


def gender_ad_gender(gender: str) -> AdGender:
    match gender:
        case GenderType.MALE:
            return AdGender.MALE
        case GenderType.FEMALE:
            return AdGender.FEMALE
        case _:
            return AdGender.ALL


def born_on_age_group(born_on: date, today: date) -> AgeGroup:
    age = today.year - born_on.year - ((today.month, today.day) < (born_on.month, born_on.day))
    return list(AgeGroup)[sum(age >= bound for bound in AGE_GROUP_BOUNDS)]


def prefecture_region(country: Country, prefecture: str) -> Region | None:
    if country != Country.JP:
        return Region.OVERSEAS

    match prefecture:
        case "北海道" | "青森県" | "岩手県" | "宮城県" | "秋田県" | "山形県" | "福島県":
            return Region.TOHOKU
        case "茨城県" | "栃木県" | "群馬県" | "埼玉県" | "千葉県" | "東京都" | "神奈川県":
            return Region.KANTO
        case "新潟県" | "富山県" | "石川県" | "福井県" | "山梨県" | "長野県" | "岐阜県" | "静岡県" | "愛知県":
            return Region.CHUBU
        case "三重県" | "滋賀県" | "京都府" | "大阪府" | "兵庫県" | "奈良県" | "和歌山県":
            return Region.KINKI
        case "鳥取県" | "島根県" | "岡山県" | "広島県" | "山口県":
            return Region.CHUGOKU
        case "徳島県" | "香川県" | "愛媛県" | "高知県":
            return Region.SHIKOKU
        case "福岡県" | "佐賀県" | "長崎県" | "熊本県" | "大分県" | "宮崎県" | "鹿児島県" | "沖縄県":
            return Region.KYUSHU
        case _:
            return None


def comment_type_no_map(type_name: CommentType) -> CommentTypeNo:
    return CommentTypeNo[type_name.name]


def path_media_type(path: str) -> MediaType | None:
    match path:
        case "video":
            return MediaType.VIDEO
        case "audio":
            return MediaType.AUDIO
        case "blog":
            return MediaType.BLOG
        case "comic":
            return MediaType.COMIC
        case "picture":
            return MediaType.PICTURE
        case "chat":
            return MediaType.CHAT
        case _:
            return None


def media_type_ogp(media_type: MediaType) -> str:
    match media_type:
        case MediaType.VIDEO:
            return "video.other"
        case MediaType.AUDIO:
            return "music.song"
        case MediaType.BLOG:
            return "article"
        case MediaType.COMIC:
            return "book"
        case MediaType.PICTURE | MediaType.CHAT:
            return "website"
        case _:
            assert_never(media_type)


def media_type_schema(media_type: MediaType) -> str:
    match media_type:
        case MediaType.VIDEO:
            return "VideoObject"
        case MediaType.AUDIO:
            return "AudioObject"
        case MediaType.BLOG:
            return "Article"
        case MediaType.COMIC:
            return "ComicStory"
        case MediaType.PICTURE | MediaType.CHAT:
            return "CreativeWork"
        case _:
            assert_never(media_type)


def product_media_type(product_type: ProductType) -> MediaType | None:
    match product_type:
        case ProductType.PLAN:
            return None
        case ProductType.BLOG:
            return MediaType.BLOG
        case ProductType.HIRES:
            return MediaType.AUDIO
        case ProductType.COMIC:
            return MediaType.COMIC
        case ProductType.PICTURE:
            return MediaType.PICTURE
        case ProductType.CHAT:
            return MediaType.CHAT
        case ProductType.MEMBERSHIP:
            return None
        case _:
            assert_never(product_type)


def product_item_type(product_type: ProductType) -> ProductItemType | None:
    match product_type:
        case ProductType.PLAN:
            return None
        case ProductType.BLOG:
            return ProductItemType.BLOG
        case ProductType.HIRES:
            return ProductItemType.AUDIO
        case ProductType.COMIC:
            return ProductItemType.COMIC
        case ProductType.PICTURE:
            return ProductItemType.PICTURE
        case ProductType.CHAT:
            return ProductItemType.CHAT
        case ProductType.MEMBERSHIP:
            return ProductItemType.CHANNEL
        case _:
            assert_never(product_type)


def price_create_checkout_error(error: PriceCreateError) -> CheckoutError:
    match error:
        case PriceCreateError.PROVIDER_REJECTED:
            return CheckoutError.PROVIDER_REJECTED
        case PriceCreateError.NETWORK_ERROR:
            return CheckoutError.NETWORK_ERROR
        case _:
            assert_never(error)


def price_create_plan_change_error(error: PriceCreateError) -> PlanChangeError:
    match error:
        case PriceCreateError.PROVIDER_REJECTED:
            return PlanChangeError.PROVIDER_REJECTED
        case PriceCreateError.NETWORK_ERROR:
            return PlanChangeError.NETWORK_ERROR
        case _:
            assert_never(error)


def ai_model(provider: AiProvider) -> str:
    match provider:
        case AiProvider.GEMINI:
            return "gemini-flash-lite-latest"
        case AiProvider.OPENAI:
            return "gpt-4o-mini"
        case AiProvider.CLAUDE:
            return "claude-opus-5-5"
        case _:
            assert_never(provider)


def ai_design_mood(mood: AiBlogDesignMood) -> str:
    match mood:
        case AiBlogDesignMood.CALM:
            return "落ち着いた雰囲気。線は実線を中心に、色は薄めにし、蛍光ペンは少なくする"
        case AiBlogDesignMood.BOLD:
            return "くっきりした雰囲気。二重線や accent を使い、基調の色を濃く使い、蛍光ペンも付ける"
        case AiBlogDesignMood.SOFT:
            return "やさしい雰囲気。点線や破線を使い、とても薄い色を中心にする"
        case _:
            assert_never(mood)


def ai_design_kind(kind: AiBlogDesignKind) -> str:
    match kind:
        case AiBlogDesignKind.LEFT_LINE:
            return "段落の左の線: p に data-line-place=\"left\" を付ける"
        case AiBlogDesignKind.HEADING_LINE:
            return "見出しの下の線: h1〜h5 に data-line-place=\"bottom\" を付ける"
        case AiBlogDesignKind.MARKER:
            return "大事な文の蛍光ペン: 段落ごとに大事な 1 文までを mark で囲む"
        case AiBlogDesignKind.DIVIDER:
            return "話題の切れ目の区切り線: 話題が変わる所に hr を入れる"
        case AiBlogDesignKind.QUOTE:
            return "引用の囲み: 引用に向く段落を blockquote で囲む"
        case AiBlogDesignKind.TEXT_COLOR:
            return "文字の色: 見出しなどの文字に span で色を付ける"
        case _:
            assert_never(kind)


def analytics_compare_metrics(metric: AnalyticsCompareMetric) -> list[AnalyticsMetric]:
    match metric:
        case AnalyticsCompareMetric.VIEW:
            return [AnalyticsMetric.VIEW]
        case AnalyticsCompareMetric.LIKE:
            return [AnalyticsMetric.LIKE, AnalyticsMetric.UNLIKE]
        case AnalyticsCompareMetric.WATCH:
            return [AnalyticsMetric.WATCH]
        case _:
            assert_never(metric)
