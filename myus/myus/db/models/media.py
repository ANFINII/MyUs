from myus.utils.functions.common import new_ulid
from django.contrib import admin
from django.db import models
from myus.utils.constants.choice import ENCODE_STATUS_CHOICES, LIVE_STOP_REASON_CHOICES, VIDEO_TYPE_CHOICES
from myus.utils.enum.media import EncodeStatus, LiveStopReason
from myus.utils.functions.file import audio_upload, comic_storage, comic_upload, hires_upload, thumbnail_upload, picture_storage, private_storage, video_upload
from .base import MediaModel
from .channel import Channel
from .metadata import Category
from .user import User


# Video
class Video(MediaModel, models.Model):
    """Video"""
    id            = models.BigAutoField(primary_key=True)
    ulid          = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    channel       = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="videos")
    category      = models.ForeignKey(Category, on_delete=models.PROTECT)
    title         = models.CharField(max_length=100)
    content       = models.TextField()
    type          = models.CharField(max_length=6, choices=VIDEO_TYPE_CHOICES)
    thumbnail     = models.ImageField(upload_to=thumbnail_upload, max_length=255, blank=True)
    video         = models.FileField(upload_to=video_upload, max_length=255, blank=True)
    convert       = models.FileField(upload_to=video_upload, max_length=255, blank=True)
    encode_status = models.CharField(max_length=10, choices=ENCODE_STATUS_CHOICES, default=EncodeStatus.ENCODING)
    view_count    = models.IntegerField(default=0)
    is_limited    = models.BooleanField()
    is_published  = models.BooleanField()
    published_at  = models.DateTimeField()
    created_at    = models.DateTimeField(auto_now_add=True)
    updated_at    = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "video"
        verbose_name_plural = "03 Video"
        indexes = [
            models.Index(fields=["channel", "is_published"], name="ix_video_channel_published"),
            models.Index(fields=["is_published", "-created_at"], name="ix_video_published_created"),
        ]


class Live(models.Model):
    """Live"""
    id              = models.BigAutoField(primary_key=True)
    channel         = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="lives")
    channel_arn     = models.CharField(max_length=200)
    ingest_endpoint = models.CharField(max_length=200)
    playback_url    = models.CharField(max_length=500)
    stream_id       = models.CharField(max_length=100, default="", blank=True)
    viewer_count    = models.IntegerField(default=0)
    stop_reason     = models.CharField(max_length=10, choices=LIVE_STOP_REASON_CHOICES, default=LiveStopReason.NONE, blank=True)
    starts_at       = models.DateTimeField()
    stopped_at      = models.DateTimeField(null=True, blank=True)
    started_at      = models.DateTimeField(null=True, blank=True)
    ended_at        = models.DateTimeField(null=True, blank=True)
    checked_at      = models.DateTimeField(null=True, blank=True)
    archived_at     = models.DateTimeField(null=True, blank=True)
    created_at      = models.DateTimeField(auto_now_add=True)
    updated_at      = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "live"
        verbose_name_plural = "03 Live"
        indexes = [
            models.Index(fields=["channel_arn"], name="ix_live_channel_arn"),
            models.Index(fields=["ended_at", "archived_at"], name="ix_live_ended_archived"),
        ]


class VideoLive(models.Model):
    """VideoLive"""
    id    = models.BigAutoField(primary_key=True)
    video = models.OneToOneField(Video, on_delete=models.CASCADE, related_name="video_live")
    live  = models.OneToOneField(Live, on_delete=models.CASCADE, related_name="video_live")

    class Meta:
        db_table = "video_live"
        verbose_name_plural = "03 VideoLive"


class LiveUsage(models.Model):
    """LiveUsage"""
    id                = models.BigAutoField(primary_key=True)
    user              = models.ForeignKey(User, on_delete=models.CASCADE, related_name="live_usages")
    month_on          = models.DateField()
    broadcast_seconds = models.IntegerField(default=0)
    viewer_seconds    = models.IntegerField(default=0)
    created_at        = models.DateTimeField(auto_now_add=True)
    updated_at        = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "live_usage"
        verbose_name_plural = "03 LiveUsage"
        constraints = [
            models.UniqueConstraint(fields=["user", "month_on"], name="uq_live_usage_user_id_month_on"),
        ]


# Audio
class Audio(MediaModel, models.Model):
    """Audio"""
    id            = models.BigAutoField(primary_key=True)
    ulid          = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    channel       = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="audios")
    category      = models.ForeignKey(Category, on_delete=models.PROTECT)
    title         = models.CharField(max_length=100)
    content       = models.TextField()
    lyric         = models.TextField()
    thumbnail     = models.ImageField(upload_to=thumbnail_upload, max_length=255, blank=True)
    audio         = models.FileField(upload_to=audio_upload, max_length=255, blank=True)
    gain          = models.FloatField(default=0)
    encode_status = models.CharField(max_length=10, choices=ENCODE_STATUS_CHOICES)
    view_count    = models.IntegerField(default=0)
    is_limited    = models.BooleanField()
    is_published  = models.BooleanField()
    published_at  = models.DateTimeField()
    created_at    = models.DateTimeField(auto_now_add=True)
    updated_at    = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "audio"
        verbose_name_plural = "03 Audio"
        indexes = [
            models.Index(fields=["channel", "is_published"], name="ix_audio_channel_published"),
            models.Index(fields=["is_published", "-created_at"], name="ix_audio_published_created"),
        ]


class Hires(models.Model):
    """Hires"""
    id          = models.BigAutoField(primary_key=True)
    audio       = models.OneToOneField(Audio, on_delete=models.CASCADE, related_name="hires")
    file        = models.FileField(upload_to=hires_upload, storage=private_storage, max_length=255)
    sample_rate = models.IntegerField()
    bit_depth   = models.IntegerField()

    def __str__(self) -> str:
        return str(self.audio_id)

    class Meta:
        db_table = "hires"
        verbose_name_plural = "03 Hires"


# Blog
class Blog(MediaModel, models.Model):
    """Blog"""
    id           = models.BigAutoField(primary_key=True)
    ulid         = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    channel      = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="blogs")
    category     = models.ForeignKey(Category, on_delete=models.PROTECT)
    title        = models.CharField(max_length=100)
    content      = models.TextField()
    richtext     = models.TextField()
    paid_text    = models.TextField(blank=True)
    thumbnail    = models.ImageField(upload_to=thumbnail_upload, max_length=255, blank=True)
    is_promotion = models.BooleanField()
    view_count   = models.IntegerField(default=0)
    is_limited   = models.BooleanField()
    is_published = models.BooleanField()
    published_at = models.DateTimeField()
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "blog"
        verbose_name_plural = "03 Blog"
        indexes = [
            models.Index(fields=["channel", "is_published"], name="ix_blog_channel_published"),
            models.Index(fields=["is_published", "-created_at"], name="ix_blog_published_created"),
        ]


# Comic
class Comic(MediaModel, models.Model):
    """Comic"""
    id           = models.BigAutoField(primary_key=True)
    ulid         = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    channel      = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="comics")
    category     = models.ForeignKey(Category, on_delete=models.PROTECT)
    title        = models.CharField(max_length=100)
    content      = models.TextField()
    thumbnail    = models.ImageField(upload_to=thumbnail_upload, max_length=255, blank=True)
    free_pages   = models.IntegerField()
    view_count   = models.IntegerField(default=0)
    is_limited   = models.BooleanField()
    is_published = models.BooleanField()
    published_at = models.DateTimeField()
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "comic"
        verbose_name_plural = "03 Comic"
        indexes = [
            models.Index(fields=["channel", "is_published"], name="ix_comic_channel_published"),
            models.Index(fields=["is_published", "-created_at"], name="ix_comic_published_created"),
        ]


class ComicPage(models.Model):
    """ComicPage"""
    id       = models.BigAutoField(primary_key=True)
    comic    = models.ForeignKey(Comic, on_delete=models.CASCADE, related_name="comic")
    image    = models.ImageField(upload_to=comic_upload, storage=comic_storage, max_length=255, blank=True)
    sequence = models.IntegerField()

    class Meta:
        db_table = "comic_page"
        verbose_name_plural = "03 ComicPage"
        constraints = [
            models.UniqueConstraint(fields=["comic", "sequence"], name="uq_comic_page_comic_id_sequence")
        ]


# Picture
class Picture(MediaModel, models.Model):
    """Picture"""
    id            = models.BigAutoField(primary_key=True)
    ulid          = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    channel       = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="pictures")
    category      = models.ForeignKey(Category, on_delete=models.PROTECT)
    title         = models.CharField(max_length=100)
    content       = models.TextField()
    thumbnail     = models.ImageField(upload_to=thumbnail_upload, max_length=255, blank=True)
    is_commercial = models.BooleanField()
    view_count    = models.IntegerField(default=0)
    is_limited    = models.BooleanField()
    is_published  = models.BooleanField()
    published_at  = models.DateTimeField()
    created_at    = models.DateTimeField(auto_now_add=True)
    updated_at    = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "picture"
        verbose_name_plural = "03 Picture"
        indexes = [
            models.Index(fields=["channel", "is_published"], name="ix_picture_channel_published"),
            models.Index(fields=["is_published", "-created_at"], name="ix_picture_published_created"),
        ]


class PictureImage(models.Model):
    """PictureImage"""
    id       = models.BigAutoField(primary_key=True)
    picture  = models.ForeignKey(Picture, on_delete=models.CASCADE, related_name="images")
    image    = models.ImageField(storage=picture_storage, max_length=255)
    format   = models.CharField(max_length=10)
    width    = models.IntegerField()
    height   = models.IntegerField()
    sequence = models.IntegerField()

    class Meta:
        db_table = "picture_image"
        verbose_name_plural = "03 PictureImage"
        constraints = [
            models.UniqueConstraint(fields=["picture", "sequence"], name="uq_picture_image_picture_id_sequence"),
        ]


# Chat
class Chat(MediaModel, models.Model):
    """Chat"""
    id           = models.BigAutoField(primary_key=True)
    ulid         = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    channel      = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="chats")
    category     = models.ForeignKey(Category, on_delete=models.PROTECT)
    title        = models.CharField(max_length=100)
    content      = models.TextField()
    thumbnail    = models.ImageField(upload_to=thumbnail_upload, max_length=255, blank=True)
    ends_on      = models.DateField(blank=True, null=True)
    sale_ends_on = models.DateField(blank=True, null=True)
    view_count   = models.IntegerField(default=0)
    is_limited   = models.BooleanField()
    is_published = models.BooleanField()
    published_at = models.DateTimeField()
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    @admin.display(description="thread")
    def thread_count(self) -> int:
        return self.message.filter(parent__isnull=True).count()

    @admin.display(description="joined")
    def joined_count(self) -> int:
        return self.message.values_list("author").distinct().count()

    class Meta:
        db_table = "chat"
        verbose_name_plural = "03 Chat"
        indexes = [
            models.Index(fields=["channel", "is_published"], name="ix_chat_channel_published"),
            models.Index(fields=["is_published", "-created_at"], name="ix_chat_published_created"),
        ]
