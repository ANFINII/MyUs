from ninja import NinjaAPI
from .advertise.advertise import AdvertiseAPI
from .analytics.analytics import ManageAnalyticsAPI
from .auth.auth import AuthAPI
from .category.category import CategoryAPI
from .channel.channel import ChannelAPI
from .comment.comment import CommentAPI
from .hashtag.hashtag import MediaHashtagAPI
from .manage.manage import ManageVideoAPI, ManageAudioAPI, ManageBlogAPI, ManageComicAPI, ManagePictureAPI, ManageChatAPI, ManageAdvertiseAPI
from .media.media import HomeAPI, VideoAPI, AudioAPI, BlogAPI, ComicAPI, PictureAPI, ChatAPI, MediaReadAPI, MediaWatchAPI
from .message.message import MessageAPI
from .payment.payment import PaymentAPI
from .playlist.playlist import PlaylistAPI
from .relation.relation import ManageRelationAPI, RelationAPI
from .series.series import ManageSeriesAPI, SeriesAPI
from .setting.setting import SettingCustomAPI, SettingMypageAPI, SettingNotificationAPI, SettingProfileAPI
from .user.user import UserAPI
from .userpage.userpage import UserpageAPI
from .watch_later.watch_later import WatchLaterAPI


api = NinjaAPI(title="MyUs API")


api.add_router("/auth", AuthAPI().router, tags=["auth"])


api.add_router("/user", UserAPI().router, tags=["user"])


api.add_router("/user", UserpageAPI().router, tags=["user"])


api.add_router("/setting/profile", SettingProfileAPI().router, tags=["Setting"])


api.add_router("/setting/mypage", SettingMypageAPI().router, tags=["Setting"])


api.add_router("/setting/custom", SettingCustomAPI().router, tags=["Setting"])


api.add_router("/setting/notification", SettingNotificationAPI().router, tags=["Setting"])


api.add_router("/payment", PaymentAPI().router, tags=["Payment"])


api.add_router("/manage/media/video", ManageVideoAPI().router, tags=["Manage Video"])


api.add_router("/manage/media/audio", ManageAudioAPI().router, tags=["Manage Audio"])


api.add_router("/manage/media/blog", ManageBlogAPI().router, tags=["Manage Blog"])


api.add_router("/manage/media/comic", ManageComicAPI().router, tags=["Manage Comic"])


api.add_router("/manage/media/picture", ManagePictureAPI().router, tags=["Manage Picture"])


api.add_router("/manage/media/chat", ManageChatAPI().router, tags=["Manage Chat"])


api.add_router("/manage/series", ManageSeriesAPI().router, tags=["Manage Series"])


api.add_router("/manage/relation", ManageRelationAPI().router, tags=["Manage Relation"])


api.add_router("/manage/advertise", ManageAdvertiseAPI().router, tags=["Manage Advertise"])


api.add_router("/manage/analytics", ManageAnalyticsAPI().router, tags=["Manage Analytics"])


api.add_router("/channel", ChannelAPI().router, tags=["Channel"])


api.add_router("/media/home", HomeAPI().router, tags=["Media Home"])


api.add_router("/media/video", VideoAPI().router, tags=["Media Video"])


api.add_router("/media/audio", AudioAPI().router, tags=["Media Audio"])


api.add_router("/media/blog", BlogAPI().router, tags=["Media Blog"])


api.add_router("/media/comic", ComicAPI().router, tags=["Media Comic"])


api.add_router("/media/picture", PictureAPI().router, tags=["Media Picture"])


api.add_router("/media/chat", ChatAPI().router, tags=["Media Chat"])


api.add_router("/media/series", SeriesAPI().router, tags=["Media Series"])


api.add_router("/media/relation", RelationAPI().router, tags=["Media Relation"])


api.add_router("/media/playlist", PlaylistAPI().router, tags=["Media Playlist"])


api.add_router("/media/watch-later", WatchLaterAPI().router, tags=["Media Watch Later"])


api.add_router("/media/read", MediaReadAPI().router, tags=["Media Read"])


api.add_router("/media/watch", MediaWatchAPI().router, tags=["Media Watch"])


api.add_router("/media/category", CategoryAPI().router, tags=["Media Category"])


api.add_router("/media/hashtag", MediaHashtagAPI().router, tags=["Media Hashtag"])


api.add_router("/media/comment", CommentAPI().router, tags=["Media Comment"])


api.add_router("/media/message", MessageAPI().router, tags=["Media Message"])


api.add_router("/advertise", AdvertiseAPI().router, tags=["Advertise"])
