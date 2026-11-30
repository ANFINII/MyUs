from django_ulid.models import ulid
from django.contrib import admin
from django.db import models
from myus.utils.constants.choice import ENCODE_STATUS_CHOICES
from myus.utils.enum.media import EncodeStatus
from myus.utils.functions.file import audio_upload, comic_storage, comic_upload, hires_upload, image_upload, picture_storage, private_storage, video_upload
from .base import MediaModel
from .channel import Channel
from .hashtag import Hashtag, VideoHashtag, AudioHashtag, BlogHashtag, ComicHashtag, PictureHashtag, ChatHashtag
from .master import Category
from .user import User


# Video
class Video(MediaModel, models.Model):
    """Video"""
    id             = models.BigAutoField(primary_key=True)
    ulid           = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    channel        = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="videos")
    category       = models.ForeignKey(Category, on_delete=models.PROTECT)
    title          = models.CharField(max_length=100)
    content        = models.TextField()
    image          = models.ImageField(upload_to=image_upload, max_length=255, blank=True)
    video          = models.FileField(upload_to=video_upload, max_length=255, blank=True)
    convert        = models.FileField(upload_to=video_upload, max_length=255, blank=True)
    encode_status  = models.CharField(max_length=10, choices=ENCODE_STATUS_CHOICES, default=EncodeStatus.ENCODING)
    is_ad_shown    = models.BooleanField()
    view_count     = models.IntegerField(default=0)
    like           = models.ManyToManyField(User, related_name="video_like", blank=True)
    hashtag        = models.ManyToManyField(Hashtag, through=VideoHashtag, blank=True)
    is_member_only = models.BooleanField()
    is_published   = models.BooleanField()
    published_at   = models.DateTimeField()
    created_at     = models.DateTimeField(auto_now_add=True)
    updated_at     = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "video"
        verbose_name_plural = "01 Video"
        indexes = [
            models.Index(fields=["channel", "is_published"], name="ix_video_channel_published"),
            models.Index(fields=["is_published", "-created_at"], name="ix_video_published_created"),
        ]



# Audio
class Audio(MediaModel, models.Model):
    """Audio"""
    id             = models.BigAutoField(primary_key=True)
    ulid           = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    channel        = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="audios")
    category       = models.ForeignKey(Category, on_delete=models.PROTECT)
    title          = models.CharField(max_length=100)
    content        = models.TextField()
    lyric          = models.TextField()
    image          = models.ImageField(upload_to=image_upload, max_length=255, blank=True)
    audio          = models.FileField(upload_to=audio_upload, max_length=255, blank=True)
    gain           = models.FloatField(default=0)
    encode_status  = models.CharField(max_length=10, choices=ENCODE_STATUS_CHOICES)
    view_count     = models.IntegerField(default=0)
    like           = models.ManyToManyField(User, related_name="audio_like", blank=True)
    hashtag        = models.ManyToManyField(Hashtag, through=AudioHashtag, blank=True)
    is_member_only = models.BooleanField()
    is_published   = models.BooleanField()
    published_at   = models.DateTimeField()
    created_at     = models.DateTimeField(auto_now_add=True)
    updated_at     = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "audio"
        verbose_name_plural = "02 Audio"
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

    def __str__(self):
        return str(self.audio_id)

    class Meta:
        db_table = "hires"
        verbose_name_plural = "02 Hires"


# Blog
class Blog(MediaModel, models.Model):
    """Blog"""
    id             = models.BigAutoField(primary_key=True)
    ulid           = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    channel        = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="blogs")
    category       = models.ForeignKey(Category, on_delete=models.PROTECT)
    title          = models.CharField(max_length=100)
    content        = models.TextField()
    richtext       = models.TextField()
    paid_text      = models.TextField(blank=True)
    image          = models.ImageField(upload_to=image_upload, max_length=255, blank=True)
    is_promotion   = models.BooleanField()
    view_count     = models.IntegerField(default=0)
    like           = models.ManyToManyField(User, related_name="blog_like", blank=True)
    hashtag        = models.ManyToManyField(Hashtag, through=BlogHashtag, blank=True)
    is_member_only = models.BooleanField()
    is_published   = models.BooleanField()
    published_at   = models.DateTimeField()
    created_at     = models.DateTimeField(auto_now_add=True)
    updated_at     = models.DateTimeField(auto_now=True)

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
    id             = models.BigAutoField(primary_key=True)
    ulid           = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    channel        = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="comics")
    category       = models.ForeignKey(Category, on_delete=models.PROTECT)
    title          = models.CharField(max_length=100)
    content        = models.TextField()
    image          = models.ImageField(upload_to=image_upload, max_length=255, blank=True)
    free_pages     = models.IntegerField()
    view_count     = models.IntegerField(default=0)
    like           = models.ManyToManyField(User, related_name="comic_like", blank=True)
    hashtag        = models.ManyToManyField(Hashtag, through=ComicHashtag, blank=True)
    is_member_only = models.BooleanField()
    is_published   = models.BooleanField()
    published_at   = models.DateTimeField()
    created_at     = models.DateTimeField(auto_now_add=True)
    updated_at     = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "comic"
        verbose_name_plural = "04 Comic"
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
        verbose_name_plural = "04 ComicPage"
        constraints = [
            models.UniqueConstraint(fields=["comic", "sequence"], name="uq_comic_page_comic_id_sequence")
        ]


# Picture
class Picture(MediaModel, models.Model):
    """Picture"""
    id             = models.BigAutoField(primary_key=True)
    ulid           = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    channel        = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="pictures")
    category       = models.ForeignKey(Category, on_delete=models.PROTECT)
    title          = models.CharField(max_length=100)
    content        = models.TextField()
    image          = models.ImageField(upload_to=image_upload, max_length=255, blank=True)
    is_commercial  = models.BooleanField()
    view_count     = models.IntegerField(default=0)
    like           = models.ManyToManyField(User, related_name="picture_like", blank=True)
    hashtag        = models.ManyToManyField(Hashtag, through=PictureHashtag, blank=True)
    is_member_only = models.BooleanField()
    is_published   = models.BooleanField()
    published_at   = models.DateTimeField()
    created_at     = models.DateTimeField(auto_now_add=True)
    updated_at     = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "picture"
        verbose_name_plural = "05 Picture"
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
        verbose_name_plural = "05 PictureImage"
        constraints = [
            models.UniqueConstraint(fields=["picture", "sequence"], name="uq_picture_image_picture_id_sequence"),
        ]


# Chat
class Chat(MediaModel, models.Model):
    """Chat"""
    id             = models.BigAutoField(primary_key=True)
    ulid           = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    channel        = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="chats")
    category       = models.ForeignKey(Category, on_delete=models.PROTECT)
    title          = models.CharField(max_length=100)
    content        = models.TextField()
    ends_on        = models.DateField(blank=True, null=True)
    sale_ends_on   = models.DateField(blank=True, null=True)
    view_count     = models.IntegerField(default=0)
    like           = models.ManyToManyField(User, related_name="chat_like", blank=True)
    hashtag        = models.ManyToManyField(Hashtag, through=ChatHashtag, blank=True)
    is_member_only = models.BooleanField()
    is_published   = models.BooleanField()
    published_at   = models.DateTimeField()
    created_at     = models.DateTimeField(auto_now_add=True)
    updated_at     = models.DateTimeField(auto_now=True)

    @admin.display(description="thread")
    def thread_count(self) -> int:
        return self.message.filter(parent__isnull=True).count()

    @admin.display(description="joined")
    def joined_count(self) -> int:
        return self.message.values_list("author").distinct().count()

    class Meta:
        db_table = "chat"
        verbose_name_plural = "06 Chat"
        indexes = [
            models.Index(fields=["channel", "is_published"], name="ix_chat_channel_published"),
            models.Index(fields=["is_published", "-created_at"], name="ix_chat_published_created"),
        ]
