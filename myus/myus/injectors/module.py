from injector import Module, multiprovider, provider, singleton
from myus.adapter.outbound.ai.claude.provider import ClaudeProvider
from myus.adapter.outbound.ai.gemini.provider import GeminiProvider
from myus.adapter.outbound.ai.openai.provider import OpenAiProvider
from myus.adapter.outbound.db.access_log.repository import AccessLogRepository
from myus.adapter.outbound.db.advertise.log.repository import AdvertiseLogRepository
from myus.adapter.outbound.db.advertise.repository import AdvertiseRepository
from myus.adapter.outbound.db.advertise.share.repository import AdvertiseShareRepository
from myus.adapter.outbound.db.advertise.share_channel.repository import AdvertiseShareChannelRepository
from myus.adapter.outbound.db.analytics.ai.repository import AnalyticsAiHistoryRepository
from myus.adapter.outbound.db.analytics.daily.repository import AnalyticsDailyRepository
from myus.adapter.outbound.db.analytics.repository import AnalyticsRepository
from myus.adapter.outbound.db.analytics.viewer.repository import AnalyticsViewerRepository
from myus.adapter.outbound.db.category.repository import CategoryRepository
from myus.adapter.outbound.db.channel.repository import ChannelRepository
from myus.adapter.outbound.db.comment.repository import CommentRepository
from myus.adapter.outbound.db.es.ledger_index.repository import LedgerEntryIndexRepository
from myus.adapter.outbound.db.es.projection.repository import ProjectionProgressRepository
from myus.adapter.outbound.db.es.repository import EventStoreRepository
from myus.adapter.outbound.db.follow.repository import FollowRepository
from myus.adapter.outbound.db.hashtag.repository import HashtagRepository
from myus.adapter.outbound.db.like.repository import LikeRepository
from myus.adapter.outbound.db.live.repository import LiveRepository
from myus.adapter.outbound.db.live.usage.repository import LiveUsageRepository
from myus.adapter.outbound.db.media.audio.repository import AudioRepository
from myus.adapter.outbound.db.media.blog.repository import BlogRepository
from myus.adapter.outbound.db.media.chat.repository import ChatRepository
from myus.adapter.outbound.db.media.comic.repository import ComicRepository
from myus.adapter.outbound.db.media.picture.repository import PictureRepository
from myus.adapter.outbound.db.media.video.live.repository import VideoLiveRepository
from myus.adapter.outbound.db.media.video.repository import VideoRepository
from myus.adapter.outbound.db.message.reaction.repository import MessageReactionRepository
from myus.adapter.outbound.db.message.repository import MessageRepository
from myus.adapter.outbound.db.message.vote.repository import MessagePollVoteRepository
from myus.adapter.outbound.db.ng_word.repository import NgWordRepository
from myus.adapter.outbound.db.notification.repository import NotificationRepository
from myus.adapter.outbound.db.payment.customer.repository import PaymentCustomerRepository
from myus.adapter.outbound.db.payment.event.repository import PaymentEventRepository
from myus.adapter.outbound.db.payment.ledger.repository import LedgerEntryRepository
from myus.adapter.outbound.db.payment.payout.repository import PayoutRepository
from myus.adapter.outbound.db.payment.price_notice.repository import PriceNoticeRepository
from myus.adapter.outbound.db.payment.purchase.repository import PurchaseRepository
from myus.adapter.outbound.db.payment.seller.repository import PaymentSellerRepository
from myus.adapter.outbound.db.payment.subscription.repository import SubscriptionRepository
from myus.adapter.outbound.db.payment.transaction.repository import TransactionRepository
from myus.adapter.outbound.db.playlist.repository import PlaylistRepository
from myus.adapter.outbound.db.product.repository import ProductRepository
from myus.adapter.outbound.db.quip.bookmark.repository import QuipBookmarkRepository
from myus.adapter.outbound.db.quip.repository import QuipRepository
from myus.adapter.outbound.db.quip.repost.repository import QuipRepostRepository
from myus.adapter.outbound.db.relation.repository import RelationRepository
from myus.adapter.outbound.db.search_tag.repository import SearchTagRepository
from myus.adapter.outbound.db.series.repository import SeriesRepository
from myus.adapter.outbound.db.subscribe.repository import SubscribeRepository
from myus.adapter.outbound.db.user.repository import UserRepository
from myus.adapter.outbound.db.view_log.repository import ViewLogRepository
from myus.adapter.outbound.db.watch_history.repository import WatchHistoryRepository
from myus.adapter.outbound.db.watch_later.repository import WatchLaterRepository
from myus.adapter.outbound.live.ivs.provider import IvsProvider
from myus.adapter.outbound.payment.stripe.provider import StripeProvider
from myus.domain.access_log.interface import AccessLogInterface
from myus.domain.advertise.interface import AdvertiseInterface
from myus.domain.advertise.log.interface import AdvertiseLogInterface
from myus.domain.advertise.share.interface import AdvertiseShareInterface
from myus.domain.advertise.share_channel.interface import AdvertiseShareChannelInterface
from myus.domain.ai.interface import AiInterface
from myus.domain.analytics.ai.interface import AnalyticsAiHistoryInterface
from myus.domain.analytics.daily.interface import AnalyticsDailyInterface
from myus.domain.analytics.interface import AnalyticsInterface
from myus.domain.analytics.viewer.interface import AnalyticsViewerInterface
from myus.domain.category.interface import CategoryInterface
from myus.domain.channel.interface import ChannelInterface
from myus.domain.comment.interface import CommentInterface
from myus.domain.es.interface import EventStoreInterface
from myus.domain.es.ledger_index.interface import LedgerEntryIndexInterface
from myus.domain.es.projection.interface import ProjectionProgressInterface
from myus.domain.follow.interface import FollowInterface
from myus.domain.hashtag.interface import HashtagInterface
from myus.domain.like.interface import LikeInterface
from myus.domain.live.interface import LiveInterface
from myus.domain.live.provider.interface import LiveProviderInterface
from myus.domain.live.usage.interface import LiveUsageInterface
from myus.domain.media.audio.interface import AudioInterface
from myus.domain.media.blog.interface import BlogInterface
from myus.domain.media.chat.interface import ChatInterface
from myus.domain.media.comic.interface import ComicInterface
from myus.domain.media.picture.interface import PictureInterface
from myus.domain.media.video.interface import VideoInterface
from myus.domain.media.video.live.interface import VideoLiveInterface
from myus.domain.message.interface import MessageInterface
from myus.domain.message.reaction.interface import MessageReactionInterface
from myus.domain.message.vote.interface import MessagePollVoteInterface
from myus.domain.ng_word.interface import NgWordInterface
from myus.domain.notification.interface import NotificationInterface
from myus.domain.payment.customer.interface import PaymentCustomerInterface
from myus.domain.payment.event.interface import PaymentEventInterface
from myus.domain.payment.ledger.event import LEDGER_EVENT_CLASSES
from myus.domain.payment.ledger.interface import LedgerEntryInterface
from myus.domain.payment.payout.event import PAYOUT_EVENT_CLASSES
from myus.domain.payment.payout.interface import PayoutInterface
from myus.domain.payment.price_notice.interface import PriceNoticeInterface
from myus.domain.payment.provider.interface import PaymentInterface
from myus.domain.payment.purchase.interface import PurchaseInterface
from myus.domain.payment.seller.interface import PaymentSellerInterface
from myus.domain.payment.subscription.event import SUBSCRIPTION_EVENT_CLASSES
from myus.domain.payment.subscription.interface import SubscriptionInterface
from myus.domain.payment.transaction.event import TRANSACTION_EVENT_CLASSES
from myus.domain.payment.transaction.interface import TransactionInterface
from myus.domain.playlist.interface import PlaylistInterface
from myus.domain.product.interface import ProductInterface
from myus.domain.quip.bookmark.interface import QuipBookmarkInterface
from myus.domain.quip.interface import QuipInterface
from myus.domain.quip.repost.interface import QuipRepostInterface
from myus.domain.relation.interface import RelationInterface
from myus.domain.search_tag.interface import SearchTagInterface
from myus.domain.series.interface import SeriesInterface
from myus.domain.subscribe.interface import SubscribeInterface
from myus.domain.user.interface import UserInterface
from myus.domain.view_log.interface import ViewLogInterface
from myus.domain.watch_history.interface import WatchHistoryInterface
from myus.domain.watch_later.interface import WatchLaterInterface
from myus.utils.enum.ai import AiProvider
from myus.utils.enum.payment import PaymentProvider


class UserModule(Module):
    @provider
    def provide_user_repository(self) -> UserInterface:
        return UserRepository()


class ChannelModule(Module):
    @provider
    def provide_channel_repository(self) -> ChannelInterface:
        return ChannelRepository()


class MediaModule(Module):
    @provider
    def provide_video_repository(self) -> VideoInterface:
        return VideoRepository()

    @provider
    def provide_audio_repository(self) -> AudioInterface:
        return AudioRepository()

    @provider
    def provide_blog_repository(self) -> BlogInterface:
        return BlogRepository()

    @provider
    def provide_comic_repository(self) -> ComicInterface:
        return ComicRepository()

    @provider
    def provide_picture_repository(self) -> PictureInterface:
        return PictureRepository()

    @provider
    def provide_chat_repository(self) -> ChatInterface:
        return ChatRepository()


class LiveModule(Module):
    @provider
    def provide_live_repository(self) -> LiveInterface:
        return LiveRepository()

    @provider
    def provide_video_live_repository(self) -> VideoLiveInterface:
        return VideoLiveRepository()

    @provider
    def provide_live_usage_repository(self) -> LiveUsageInterface:
        return LiveUsageRepository()

    @provider
    def provide_live_provider(self) -> LiveProviderInterface:
        return IvsProvider()


class AdvertiseModule(Module):
    @provider
    def provide_advertise_repository(self) -> AdvertiseInterface:
        return AdvertiseRepository()


class CategoryModule(Module):
    @provider
    def provide_category_repository(self) -> CategoryInterface:
        return CategoryRepository()


class HashtagModule(Module):
    @provider
    def provide_hashtag_repository(self) -> HashtagInterface:
        return HashtagRepository()


class CommentModule(Module):
    @provider
    def provide_comment_repository(self) -> CommentInterface:
        return CommentRepository()


class MessageModule(Module):
    @provider
    def provide_message_repository(self) -> MessageInterface:
        return MessageRepository()


class MessageReactionModule(Module):
    @provider
    def provide_message_reaction_repository(self) -> MessageReactionInterface:
        return MessageReactionRepository()


class MessagePollVoteModule(Module):
    @provider
    def provide_message_poll_vote_repository(self) -> MessagePollVoteInterface:
        return MessagePollVoteRepository()


class QuipModule(Module):
    @provider
    def provide_quip_repository(self) -> QuipInterface:
        return QuipRepository()


class QuipRepostModule(Module):
    @provider
    def provide_quip_repost_repository(self) -> QuipRepostInterface:
        return QuipRepostRepository()


class QuipBookmarkModule(Module):
    @provider
    def provide_quip_bookmark_repository(self) -> QuipBookmarkInterface:
        return QuipBookmarkRepository()


class PlaylistModule(Module):
    @provider
    def provide_playlist_repository(self) -> PlaylistInterface:
        return PlaylistRepository()


class SeriesModule(Module):
    @provider
    def provide_series_repository(self) -> SeriesInterface:
        return SeriesRepository()


class RelationModule(Module):
    @provider
    def provide_relation_repository(self) -> RelationInterface:
        return RelationRepository()


class SearchTagModule(Module):
    @provider
    def provide_search_tag_repository(self) -> SearchTagInterface:
        return SearchTagRepository()


class NotificationModule(Module):
    @provider
    def provide_notification_repository(self) -> NotificationInterface:
        return NotificationRepository()


class AccessLogModule(Module):
    @provider
    def provide_access_log_repository(self) -> AccessLogInterface:
        return AccessLogRepository()


class ViewLogModule(Module):
    @provider
    def provide_view_log_repository(self) -> ViewLogInterface:
        return ViewLogRepository()


class AdvertiseLogModule(Module):
    @provider
    def provide_advertise_log_repository(self) -> AdvertiseLogInterface:
        return AdvertiseLogRepository()


class AdvertiseShareModule(Module):
    @provider
    def provide_advertise_share_repository(self) -> AdvertiseShareInterface:
        return AdvertiseShareRepository()


class AdvertiseShareChannelModule(Module):
    @provider
    def provide_advertise_share_channel_repository(self) -> AdvertiseShareChannelInterface:
        return AdvertiseShareChannelRepository()


class AnalyticsModule(Module):
    @provider
    def provide_analytics_repository(self) -> AnalyticsInterface:
        return AnalyticsRepository()


class AnalyticsAiHistoryModule(Module):
    @provider
    def provide_analytics_ai_history_repository(self) -> AnalyticsAiHistoryInterface:
        return AnalyticsAiHistoryRepository()


class AnalyticsDailyModule(Module):
    @provider
    def provide_analytics_daily_repository(self) -> AnalyticsDailyInterface:
        return AnalyticsDailyRepository()


class AnalyticsViewerModule(Module):
    @provider
    def provide_analytics_viewer_repository(self) -> AnalyticsViewerInterface:
        return AnalyticsViewerRepository()


class FollowModule(Module):
    @provider
    def provide_follow_repository(self) -> FollowInterface:
        return FollowRepository()


class SubscribeModule(Module):
    @provider
    def provide_subscribe_repository(self) -> SubscribeInterface:
        return SubscribeRepository()


class WatchLaterModule(Module):
    @provider
    def provide_watch_later_repository(self) -> WatchLaterInterface:
        return WatchLaterRepository()


class WatchHistoryModule(Module):
    @provider
    def provide_watch_history_repository(self) -> WatchHistoryInterface:
        return WatchHistoryRepository()


class LikeModule(Module):
    @provider
    def provide_like_repository(self) -> LikeInterface:
        return LikeRepository()


class NgWordModule(Module):
    @provider
    def provide_ng_word_repository(self) -> NgWordInterface:
        return NgWordRepository()


class AiModule(Module):
    @singleton
    @multiprovider
    def provide_ai_providers(self) -> dict[AiProvider, AiInterface]:
        return {AiProvider.GEMINI: GeminiProvider(), AiProvider.OPENAI: OpenAiProvider(), AiProvider.CLAUDE: ClaudeProvider()}


class PaymentModule(Module):
    @singleton
    @multiprovider
    def provide_payment_providers(self) -> dict[PaymentProvider, PaymentInterface]:
        return {PaymentProvider.STRIPE: StripeProvider()}

    @provider
    def provide_payment_event_repository(self) -> PaymentEventInterface:
        return PaymentEventRepository()

    @provider
    def provide_payment_customer_repository(self) -> PaymentCustomerInterface:
        return PaymentCustomerRepository()

    @provider
    def provide_payment_seller_repository(self) -> PaymentSellerInterface:
        return PaymentSellerRepository()

    @provider
    def provide_product_repository(self) -> ProductInterface:
        return ProductRepository()

    @provider
    def provide_price_notice_repository(self) -> PriceNoticeInterface:
        return PriceNoticeRepository()

    @provider
    def provide_purchase_repository(self) -> PurchaseInterface:
        return PurchaseRepository()

    @provider
    def provide_subscription_repository(self) -> SubscriptionInterface:
        return SubscriptionRepository()

    @provider
    def provide_transaction_repository(self) -> TransactionInterface:
        return TransactionRepository()

    @provider
    def provide_ledger_entry_repository(self) -> LedgerEntryInterface:
        return LedgerEntryRepository()

    @provider
    def provide_payout_repository(self) -> PayoutInterface:
        return PayoutRepository()


class EsModule(Module):
    @provider
    def provide_event_store_repository(self) -> EventStoreInterface:
        return EventStoreRepository(SUBSCRIPTION_EVENT_CLASSES | TRANSACTION_EVENT_CLASSES | PAYOUT_EVENT_CLASSES | LEDGER_EVENT_CLASSES)

    @provider
    def provide_projection_progress_repository(self) -> ProjectionProgressInterface:
        return ProjectionProgressRepository()

    @provider
    def provide_ledger_entry_index_repository(self) -> LedgerEntryIndexInterface:
        return LedgerEntryIndexRepository()
