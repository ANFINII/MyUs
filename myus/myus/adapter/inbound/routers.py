from ninja import NinjaAPI
from .advertise.router import AdvertiseAPI
from .analytics.router import AnalyticsAPI
from .auth.router import AuthAPI
from .channel.router import ChannelAPI
from .health.router import HealthAPI
from .live.router import LiveAPI
from .media.collection.playlist.router import PlaylistAPI
from .media.collection.series.router import SeriesAPI
from .media.collection.watch_later.router import WatchLaterAPI
from .media.collection.watch_history.router import WatchHistoryAPI
from .media.interaction.comment.router import CommentAPI
from .media.interaction.like.router import LikeAPI
from .media.interaction.message.router import MessageAPI
from .media.main.audio.router import AudioAPI
from .media.main.blog.router import BlogAPI
from .media.main.chat.router import ChatAPI
from .media.main.comic.router import ComicAPI
from .media.main.picture.router import PictureAPI
from .media.main.video.router import VideoAPI
from .media.metadata.category.router import CategoryAPI
from .media.metadata.hashtag.router import HashtagAPI
from .media.metadata.relation.router import RelationAPI
from .media.router import HomeAPI, RankingAPI, MediaLinkAPI, MediaViewAPI
from .ogp.router import OgpAPI
from .payment.router import PaymentAPI
from .quip.router import QuipAPI
from .setting.router import SettingProfileAPI, SettingMypageAPI, SettingCustomAPI, SettingNotificationAPI
from .sitemap.router import SitemapAPI
from .user.router import UserAPI
from .userpage.router import UserpageAPI


api = NinjaAPI(title="MyUs API")

api.add_router("/auth", AuthAPI().router, tags=["auth"])
api.add_router("/user", UserAPI().router, tags=["user"])
api.add_router("/userpage", UserpageAPI().router, tags=["Userpage"])
api.add_router("/channel", ChannelAPI().router, tags=["Channel"])
api.add_router("/live", LiveAPI().router, tags=["Live"])
api.add_router("/quip", QuipAPI().router, tags=["Quip"])
api.add_router("/payment", PaymentAPI().router, tags=["Payment"])
api.add_router("/advertise", AdvertiseAPI().router, tags=["Advertise"])
api.add_router("/analytics", AnalyticsAPI().router, tags=["Analytics"])

api.add_router("/setting/profile", SettingProfileAPI().router, tags=["Setting"])
api.add_router("/setting/mypage", SettingMypageAPI().router, tags=["Setting"])
api.add_router("/setting/custom", SettingCustomAPI().router, tags=["Setting"])
api.add_router("/setting/notification", SettingNotificationAPI().router, tags=["Setting"])

api.add_router("/media/home", HomeAPI().router, tags=["Media Home"])
api.add_router("/media/ranking", RankingAPI().router, tags=["Media Ranking"])
api.add_router("/media/link", MediaLinkAPI().router, tags=["Media Link"])
api.add_router("/media/view", MediaViewAPI().router, tags=["Media View"])

api.add_router("/media/video", VideoAPI().router, tags=["Media Video"])
api.add_router("/media/audio", AudioAPI().router, tags=["Media Audio"])
api.add_router("/media/blog", BlogAPI().router, tags=["Media Blog"])
api.add_router("/media/comic", ComicAPI().router, tags=["Media Comic"])
api.add_router("/media/picture", PictureAPI().router, tags=["Media Picture"])
api.add_router("/media/chat", ChatAPI().router, tags=["Media Chat"])

api.add_router("/media/metadata/category", CategoryAPI().router, tags=["Media Metadata Category"])
api.add_router("/media/metadata/hashtag", HashtagAPI().router, tags=["Media Metadata Hashtag"])
api.add_router("/media/metadata/relation", RelationAPI().router, tags=["Media Metadata Relation"])

api.add_router("/media/collection/series", SeriesAPI().router, tags=["Media Collection Series"])
api.add_router("/media/collection/playlist", PlaylistAPI().router, tags=["Media Collection Playlist"])
api.add_router("/media/collection/watch-later", WatchLaterAPI().router, tags=["Media Collection Watch Later"])
api.add_router("/media/collection/watch-history", WatchHistoryAPI().router, tags=["Media Collection Watch History"])

api.add_router("/media/interaction/like", LikeAPI().router, tags=["Media Interaction Like"])
api.add_router("/media/interaction/comment", CommentAPI().router, tags=["Media Interaction Comment"])
api.add_router("/media/interaction/message", MessageAPI().router, tags=["Media Interaction Message"])

api.add_router("/health", HealthAPI().router, tags=["Health"])
api.add_router("/sitemap", SitemapAPI().router, tags=["Sitemap"])
api.add_router("/ogp", OgpAPI().router, tags=["Ogp"])
