from typing import assert_never
from ..enum.ai import AiProvider
from ..enum.analytics import AnalyticsCompareMetric, AnalyticsMetric
from ..enum.i18n import Country, Currency, Locale, Region
from ..enum.media import CommentType, CommentTypeNo, MediaType
from ..enum.payment import CheckoutError, PlanChangeError, PriceCreateError, ProductItemType, ProductType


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


def comment_type_no_map(type_name: CommentType) -> CommentTypeNo:
    return CommentTypeNo[type_name.name]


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
