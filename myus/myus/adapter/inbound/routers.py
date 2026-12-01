from ninja import NinjaAPI
from .advertise.router import AdvertiseAPI
from .analytics.router import ManageAnalyticsAPI, AnalyticsWatchAPI
from .auth.router import AuthAPI
from .channel.router import ChannelAPI
from .manage.advertise.router import ManageAdvertiseAPI
from .manage.audio.router import ManageAudioAPI
from .manage.blog.router import ManageBlogAPI
from .manage.chat.router import ManageChatAPI
from .manage.comic.router import ManageComicAPI
from .manage.picture.router import ManagePictureAPI
from .manage.video.router import ManageVideoAPI
from .media.collection.playlist.router import PlaylistAPI
from .media.collection.series.router import ManageSeriesAPI, SeriesAPI
from .media.collection.watch_later.router import WatchLaterAPI
from .media.interaction.comment.router import CommentAPI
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
from .media.router import HomeAPI, MediaViewAPI
from .payment.router import PaymentAPI
from .setting.router import SettingProfileAPI, SettingMypageAPI, SettingCustomAPI, SettingNotificationAPI
from .user.router import UserAPI
from .userpage.router import UserpageAPI


api = NinjaAPI(title="MyUs API")

api.add_router("/auth", AuthAPI().router, tags=["auth"])
api.add_router("/user", UserAPI().router, tags=["user"])
api.add_router("/user", UserpageAPI().router, tags=["user"])
api.add_router("/channel", ChannelAPI().router, tags=["Channel"])
api.add_router("/payment", PaymentAPI().router, tags=["Payment"])
api.add_router("/advertise", AdvertiseAPI().router, tags=["Advertise"])

api.add_router("/setting/profile", SettingProfileAPI().router, tags=["Setting"])
api.add_router("/setting/mypage", SettingMypageAPI().router, tags=["Setting"])
api.add_router("/setting/custom", SettingCustomAPI().router, tags=["Setting"])
api.add_router("/setting/notification", SettingNotificationAPI().router, tags=["Setting"])

api.add_router("/manage/video", ManageVideoAPI().router, tags=["Manage Video"])
api.add_router("/manage/audio", ManageAudioAPI().router, tags=["Manage Audio"])
api.add_router("/manage/blog", ManageBlogAPI().router, tags=["Manage Blog"])
api.add_router("/manage/comic", ManageComicAPI().router, tags=["Manage Comic"])
api.add_router("/manage/picture", ManagePictureAPI().router, tags=["Manage Picture"])
api.add_router("/manage/chat", ManageChatAPI().router, tags=["Manage Chat"])
api.add_router("/manage/series", ManageSeriesAPI().router, tags=["Manage Series"])
api.add_router("/manage/advertise", ManageAdvertiseAPI().router, tags=["Manage Advertise"])
api.add_router("/manage/analytics", ManageAnalyticsAPI().router, tags=["Manage Analytics"])

api.add_router("/media/home", HomeAPI().router, tags=["Media Home"])
api.add_router("/media/video", VideoAPI().router, tags=["Media Video"])
api.add_router("/media/audio", AudioAPI().router, tags=["Media Audio"])
api.add_router("/media/blog", BlogAPI().router, tags=["Media Blog"])
api.add_router("/media/comic", ComicAPI().router, tags=["Media Comic"])
api.add_router("/media/picture", PictureAPI().router, tags=["Media Picture"])
api.add_router("/media/chat", ChatAPI().router, tags=["Media Chat"])

api.add_router("/media/view", MediaViewAPI().router, tags=["Media View"])

api.add_router("/media/metadata/category", CategoryAPI().router, tags=["Media Metadata Category"])
api.add_router("/media/metadata/hashtag", HashtagAPI().router, tags=["Media Metadata Hashtag"])
api.add_router("/media/metadata/relation", RelationAPI().router, tags=["Media Metadata Relation"])

api.add_router("/media/interaction/comment", CommentAPI().router, tags=["Media Interaction Comment"])
api.add_router("/media/interaction/message", MessageAPI().router, tags=["Media Interaction Message"])

api.add_router("/media/collection/series", SeriesAPI().router, tags=["Media Collection Series"])
api.add_router("/media/collection/playlist", PlaylistAPI().router, tags=["Media Collection Playlist"])
api.add_router("/media/collection/watch-later", WatchLaterAPI().router, tags=["Media Collection Watch Later"])

api.add_router("/analytics/watch", AnalyticsWatchAPI().router, tags=["Analytics Watch"])
