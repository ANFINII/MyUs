from typing import Any
from django.contrib import admin
from django.contrib.admin.forms import AdminAuthenticationForm
from django.contrib.auth.models import Group
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.db.models import Count, QuerySet
from django.forms import ModelChoiceField, ModelForm
from django.http import HttpRequest
from django.utils import timezone
from myus.utils.functions.validation import has_email, has_username
from .models import Notification, AccessLog, Comment, Message, Quip, Follow, Advertise, AdvertiseShareChannel, ComicPage, User, UserProfile, UserMypage, UserCustom, UserNotification, SearchTag, Channel, Hashtag, Category, NgWord, Video, Live, LiveUsage, Audio, Blog, Comic, Picture, Chat


ADMIN_LOGIN_FAILURE_LIMIT = 5
ADMIN_LOGIN_LOCK_SECONDS = 60 * 60


class AdminLoginForm(AdminAuthenticationForm):
    def clean(self) -> dict[str, Any]:
        username = self.cleaned_data.get("username", "").lower()
        if has_username(username) and has_email(username):
            raise self.get_invalid_login_error()

        cache_key = f"admin_login_failure:{username}"
        failure_count = cache.get(cache_key, 0)
        if failure_count >= ADMIN_LOGIN_FAILURE_LIMIT:
            raise ValidationError("ログインの失敗が続いたため、しばらくログインできません。1時間後にお試しください。")

        try:
            cleaned_data = super().clean()
        except ValidationError:
            cache.set(cache_key, failure_count + 1, ADMIN_LOGIN_LOCK_SECONDS)
            raise

        cache.delete(cache_key)
        return cleaned_data


# Admin用の管理画面
admin.site.login_form = AdminLoginForm
admin.site.site_title = "MyUs管理者画面"
admin.site.site_header = "MyUs管理者画面"
admin.site.index_title = "メニュー"
admin.site.unregister(Group)
admin.site.disable_action("delete_selected")


class UserProfileInline(admin.StackedInline):
    model = UserProfile
    readonly_fields = ("country",)
    verbose_name = "プロファイル情報"

    def has_delete_permission(self, request: HttpRequest, obj: Any = None) -> bool:
        return False


class UserMypageInline(admin.StackedInline):
    model = UserMypage
    readonly_fields = ("follower_count", "followee_count")
    verbose_name = "マイページ情報"

    def has_delete_permission(self, request: HttpRequest, obj: Any = None) -> bool:
        return False


class UserCustomInline(admin.TabularInline):
    model = UserCustom
    readonly_fields = ("is_ad_shown",)
    verbose_name = "カスタム設定"

    def has_delete_permission(self, request: HttpRequest, obj: Any = None) -> bool:
        return False


class UserNotificationInline(admin.TabularInline):
    model = UserNotification
    verbose_name = "通知設定"

    def has_delete_permission(self, request: HttpRequest, obj: Any = None) -> bool:
        return False


class SearchTagInline(admin.TabularInline):
    model = SearchTag
    extra = 1
    max_num = 20
    verbose_name_plural = "検索タグ"


# class CommentInlineAdmin(GenericTabularInline):
#     model = Comment
#     extra = 0
#     max_num = 100
#     exclude = ("like", "reply_count")
#     fields = ("author", "parent", "text", "total_like")
#     readonly_fields = ("total_like",)
#     verbose_name_plural = "コメント"

#     def total_like(self, obj):
#         return obj.like.count()
#     total_like.short_description = "いいね数"


class MessageInlineAdmin(admin.TabularInline):
    model = Message
    extra = 0
    max_num = 100
    exclude = ("reply_count",)
    fields = ("author", "parent", "text")
    verbose_name_plural = "メッセージ"


class ComicPageInlineAdmin(admin.StackedInline):
    model = ComicPage
    extra = 0
    max_num = 200
    readonly_fields = ("image", "sequence")
    verbose_name_plural = "コミックページ情報"

    def has_delete_permission(self, request: HttpRequest, obj: Any = None) -> bool:
        return False


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ("id", "email", "username", "nickname")
    search_fields = ("email", "username", "nickname")
    ordering = ("id",)
    readonly_fields = ("joined_at",)
    inlines = [UserProfileInline, UserMypageInline, UserCustomInline, UserNotificationInline, SearchTagInline]

    def save_model(self, request: HttpRequest, obj: User, form: ModelForm, change: bool) -> None:
        if obj.banned_at is not None:
            obj.is_active = False
        super().save_model(request, obj, form, change)

    # 詳細画面
    fieldsets = [
        ("アカウント情報", {"fields": ("avatar", "email", "username", "nickname")}),
        ("権限情報", {"fields": ("is_active", "is_staff", "joined_at", "banned_at")}),
    ]


@admin.register(AccessLog)
class AccessLogAdmin(admin.ModelAdmin):
    list_display = ("id", "ip_address", "type", "type_id", "updated_at")
    search_fields = ("ip_address", "type", "type_id")
    ordering = ("id", "type", "type_id")
    readonly_fields = ("ip_address", "type", "updated_at")

    # 詳細画面
    fieldsets = [
        ("確認項目", {"fields": ("ip_address", "type", "updated_at")})
    ]


@admin.register(SearchTag)
class SearchTagAdmin(admin.ModelAdmin):
    list_display = ("id", "author", "sequence", "name")
    list_select_related = ("author",)
    list_per_page = 20
    search_fields = ("author__nickname", "name")
    ordering = ("author", "sequence")
    readonly_fields = ("author",)

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("sequence", "name")}),
        ("確認項目", {"fields": ("author",)})
    ]

    def save_model(self, request: HttpRequest, obj: Any, form: Any, change: bool) -> None:
        obj.author = request.user
        super(SearchTagAdmin, self).save_model(request, obj, form, change)


@admin.register(Hashtag)
class HashtagAdmin(admin.ModelAdmin):
    list_display = ("id", "ulid", "name")
    list_editable = ("name",)
    search_fields = ("ulid", "name")
    ordering = ("id",)
    readonly_fields = ("ulid",)

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("name",)}),
        ("確認項目", {"fields": ("ulid",)}),
    ]


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("id", "ulid", "jp_name", "en_name")
    list_editable = ("jp_name", "en_name")
    search_fields = ("ulid", "jp_name", "en_name")
    ordering = ("id",)
    readonly_fields = ("ulid",)

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("jp_name", "en_name")}),
        ("確認項目", {"fields": ("ulid",)}),
    ]


@admin.register(NgWord)
class NgWordAdmin(admin.ModelAdmin):
    list_display = ("id", "word")
    list_editable = ("word",)
    search_fields = ("word",)
    ordering = ("id",)

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("word",)}),
    ]


@admin.register(Video)
class VideoAdmin(admin.ModelAdmin):
    list_display = ("id", "channel", "title", "type", "view_count", "total_like", "comment_count", "score", "is_published", "created_at", "updated_at")
    list_select_related = ("channel",)
    search_fields = ("title", "channel__owner__nickname", "created_at")
    ordering = ("channel", "-created_at")
    readonly_fields = ("total_like", "comment_count", "created_at", "updated_at")
    # inlines = [CommentInlineAdmin]

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("channel", "title", "content", "type", "thumbnail", "video", "convert", "view_count", "is_limited", "is_published", "published_at")}),
        ("確認項目", {"fields": ("total_like", "comment_count", "created_at", "updated_at")})
    ]


@admin.register(Audio)
class AudioAdmin(admin.ModelAdmin):
    list_display = ("id", "channel", "title", "view_count", "total_like", "comment_count", "is_published", "created_at", "updated_at")
    list_select_related = ("channel",)
    search_fields = ("title", "channel__owner__nickname", "created_at")
    ordering = ("channel", "-created_at")
    readonly_fields = ("total_like", "comment_count", "created_at", "updated_at")
    # inlines = [CommentInlineAdmin]

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("channel", "title", "content", "lyric", "audio", "view_count", "is_limited", "is_published", "published_at")}),
        ("確認項目", {"fields": ("total_like", "comment_count", "created_at", "updated_at")})
    ]


@admin.register(Comic)
class ComicAdmin(admin.ModelAdmin):
    list_display = ("id", "channel", "title", "view_count", "total_like", "comment_count", "is_published", "created_at", "updated_at")
    list_select_related = ("channel",)
    search_fields = ("title", "channel__owner__nickname", "created_at")
    ordering = ("channel", "-created_at")
    readonly_fields = ("total_like", "comment_count", "created_at", "updated_at")
    # inlines = [CommentInlineAdmin, ComicPageInlineAdmin]

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("channel", "title", "content", "thumbnail", "view_count", "is_limited", "is_published", "published_at")}),
        ("確認項目", {"fields": ("total_like", "comment_count", "created_at", "updated_at")})
    ]


@admin.register(Picture)
class PictureAdmin(admin.ModelAdmin):
    list_display = ("id", "channel", "title", "view_count", "total_like", "comment_count", "is_published", "created_at", "updated_at")
    list_select_related = ("channel",)
    search_fields = ("title", "channel__owner__nickname", "created_at")
    ordering = ("channel", "-created_at")
    readonly_fields = ("total_like", "comment_count", "created_at", "updated_at")
    # inlines = [CommentInlineAdmin]

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("channel", "title", "content", "thumbnail", "is_commercial", "view_count", "is_limited", "is_published", "published_at")}),
        ("確認項目", {"fields": ("total_like", "comment_count", "created_at", "updated_at")})
    ]


@admin.register(Blog)
class BlogAdmin(admin.ModelAdmin):
    list_display = ("id", "channel", "title", "view_count", "total_like", "comment_count", "is_published", "created_at", "updated_at")
    list_select_related = ("channel",)
    search_fields = ("title", "channel__owner__nickname", "created_at")
    ordering = ("channel", "-created_at")
    readonly_fields = ("total_like", "comment_count", "created_at", "updated_at")
    # inlines = [CommentInlineAdmin]

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("channel", "title", "content", "richtext", "thumbnail", "view_count", "is_limited", "is_published", "published_at", "is_promotion")}),
        ("確認項目", {"fields": ("total_like", "comment_count", "created_at", "updated_at")})
    ]


@admin.register(Chat)
class ChatAdmin(admin.ModelAdmin):
    list_display = ("id", "channel", "title", "view_count", "total_like", "thread_count", "joined_count", "ends_on", "is_published", "created_at", "updated_at")
    list_select_related = ("channel",)
    search_fields = ("title", "channel__owner__nickname", "created_at")
    ordering = ("channel", "-created_at")
    readonly_fields = ("total_like", "thread_count", "joined_count", "created_at", "updated_at")
    inlines = [MessageInlineAdmin]

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("channel", "title", "content", "thumbnail", "view_count", "ends_on", "sale_ends_on", "is_limited", "is_published", "published_at")}),
        ("確認項目", {"fields": ("total_like", "thread_count", "joined_count", "created_at", "updated_at")})
    ]


@admin.register(Live)
class LiveAdmin(admin.ModelAdmin):
    list_display = ("id", "channel", "stop_reason", "viewer_count", "starts_at", "started_at", "ended_at", "stopped_at")
    list_select_related = ("channel",)
    search_fields = ("channel__name", "video_live__video__title")
    ordering = ("-id",)
    fields = ("channel", "starts_at", "started_at", "ended_at", "stop_reason", "stopped_at")
    readonly_fields = ("channel", "starts_at", "started_at", "ended_at", "stop_reason")


@admin.register(LiveUsage)
class LiveUsageAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "month_on", "broadcast_seconds", "viewer_seconds")
    list_select_related = ("user",)
    search_fields = ("user__nickname",)
    ordering = ("-month_on", "-viewer_seconds")


@admin.register(Follow)
class FollowAdmin(admin.ModelAdmin):
    list_display = ("id", "follower", "followee", "created_at")
    list_select_related = ("follower", "followee")
    search_fields = ("follower__nickname", "followee__nickname", "created_at")
    ordering = ("follower", "followee", "-created_at")
    readonly_fields = ("created_at",)

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("follower", "followee")}),
        ("確認項目", {"fields": ("created_at",)})
    ]


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("id", "sender", "receiver", "type_no", "type_name", "object_id", "title", "confirmed_count", "deleted_count", "created_at")
    list_select_related = ("sender", "receiver")
    search_fields = ("type_name", "created_at")
    ordering = ("type_no", "created_at")
    filter_horizontal = ("confirmed", "deleted")
    readonly_fields = ("title", "confirmed_count", "deleted_count", "created_at")

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("sender", "receiver", "type_no", "type_name", "object_id", "confirmed", "deleted")}),
        ("確認項目", {"fields": ("title", "confirmed_count", "deleted_count", "created_at")})
    ]

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False

    def get_queryset(self, request: HttpRequest) -> QuerySet[Any]:
        qs: QuerySet[Any] = super().get_queryset(request)
        return qs.prefetch_related("confirmed", "deleted")


@admin.register(Advertise)
class AdvertiseAdmin(admin.ModelAdmin):
    list_display = ("id", "author", "title", "url", "view_count", "impression", "type", "status", "ends_on", "is_published", "deleted_at", "created_at", "updated_at")
    list_select_related = ("author",)
    search_fields = ("title", "author__nickname", "created_at")
    ordering = ("author", "created_at")
    readonly_fields = ("play_amount", "click_amount", "view_count", "impression", "deleted_at", "created_at", "updated_at")

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("author", "title", "url", "content", "image", "video", "type", "status", "format", "gender", "weeks", "price", "currency", "regions", "ages", "ends_on", "is_published")}),
        ("確認項目", {"fields": ("play_amount", "click_amount", "view_count", "impression", "deleted_at", "created_at", "updated_at")})
    ]


class ChannelChoiceField(ModelChoiceField):
    def label_from_instance(self, obj: Channel) -> str:
        return f"{obj.id} {obj.name}（{obj.owner.nickname}）"


@admin.register(AdvertiseShareChannel)
class AdvertiseShareChannelAdmin(admin.ModelAdmin):
    list_display = ("id", "channel", "owner", "subscriber_count", "status", "started_at", "created_at")
    list_select_related = ("channel__owner",)
    search_fields = ("channel__name", "channel__owner__nickname")
    ordering = ("id",)
    readonly_fields = ("created_at",)
    actions = ("stop", "resume")

    def formfield_for_foreignkey(self, db_field: Any, request: HttpRequest, **kwargs: Any) -> Any:
        if db_field.name == "channel":
            return ChannelChoiceField(queryset=Channel.objects.select_related("owner"))
        return super().formfield_for_foreignkey(db_field, request, **kwargs)

    @admin.display(description="owner")
    def owner(self, obj: AdvertiseShareChannel) -> str:
        return obj.channel.owner.nickname

    @admin.display(description="subscriber_count")
    def subscriber_count(self, obj: AdvertiseShareChannel) -> int:
        return obj.channel.subscriber_count

    @admin.display(description="status")
    def status(self, obj: AdvertiseShareChannel) -> str:
        return "有効" if obj.started_at is not None else "停止"

    @admin.action(description="広告収益を停止する")
    def stop(self, request: HttpRequest, queryset: QuerySet[AdvertiseShareChannel]) -> None:
        count = queryset.filter(started_at__isnull=False).update(started_at=None)
        self.message_user(request, f"{count}件を停止しました")

    @admin.action(description="停止を解除し、今から有効にする")
    def resume(self, request: HttpRequest, queryset: QuerySet[AdvertiseShareChannel]) -> None:
        count = queryset.filter(started_at__isnull=True).update(started_at=timezone.now())
        self.message_user(request, f"{count}件を有効にしました")

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("channel", "started_at")}),
        ("確認項目", {"fields": ("created_at",)}),
    ]


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ("id", "type_no", "type_name", "object_id", "author", "parent", "text", "total_like", "reply_count", "created_at", "updated_at")
    list_select_related = ("author", "parent")
    search_fields = ("text", "author__nickname", "created_at", "updated_at")
    ordering = ("created_at",)
    readonly_fields = ("total_like", "reply_count", "created_at", "updated_at")

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("author", "parent", "text", "type_no", "type_name", "object_id")}),
        ("確認項目", {"fields": ("total_like", "reply_count", "created_at", "updated_at")})
    ]

    def get_queryset(self, request: HttpRequest) -> Any:
        return super().get_queryset(request).annotate(reply_count=Count("reply"))


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ("id", "author", "chat", "parent", "text", "reply_count", "created_at", "updated_at")
    list_select_related = ("author", "chat", "parent")
    search_fields = ("text", "author__nickname", "created_at", "updated_at")
    ordering = ("created_at",)
    readonly_fields = ("reply_count", "created_at", "updated_at")

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("author", "chat", "parent", "text")}),
        ("確認項目", {"fields": ("reply_count", "created_at", "updated_at")})
    ]

    def get_queryset(self, request: HttpRequest) -> Any:
        return super().get_queryset(request).annotate(reply_count=Count("reply"))


@admin.register(Quip)
class QuipAdmin(admin.ModelAdmin):
    list_display = ("id", "author", "channel", "parent", "text", "reply_count", "created_at", "updated_at")
    list_select_related = ("author", "channel", "parent")
    search_fields = ("text", "author__nickname", "created_at", "updated_at")
    ordering = ("created_at",)
    readonly_fields = ("reply_count", "created_at", "updated_at")

    # 詳細画面
    fieldsets = [
        ("編集項目", {"fields": ("author", "channel", "parent", "text")}),
        ("確認項目", {"fields": ("reply_count", "created_at", "updated_at")})
    ]

    def get_queryset(self, request: HttpRequest) -> Any:
        return super().get_queryset(request).annotate(reply_total=Count("reply"))

    @admin.display(description="reply")
    def reply_count(self, obj: Quip) -> int:
        return int(getattr(obj, "reply_total", 0))
