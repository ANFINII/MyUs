from django_ulid.models import ulid
from django.contrib import admin
from django.db import models
from django.utils import timezone
from myus.utils.constants.choice import ENCODE_STATUS_CHOICES
from myus.utils.enum.media import EncodeStatus
from myus.utils.functions.file import audio_upload, comic_storage, comic_upload, hires_upload, image_upload, picture_storage, private_storage, video_upload
from .base import MediaModel
from .channel import Channel
from .hashtag import Hashtag, VideoHashtag, AudioHashtag, BlogHashtag, ComicHashtag, PictureHashtag, ChatHashtag
from .master import Category
from .user import User


# Video
class Video(models.Model, MediaModel):
    """Video"""
    id            = models.BigAutoField(primary_key=True)
    ulid          = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    channel       = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="videos")
    title         = models.CharField(max_length=100)
    content       = models.TextField()
    image         = models.ImageField(upload_to=image_upload, max_length=255, blank=True)
    video         = models.FileField(upload_to=video_upload, max_length=255, blank=True)
    convert       = models.FileField(upload_to=video_upload, max_length=255, blank=True)
    encode_status = models.CharField(max_length=10, choices=ENCODE_STATUS_CHOICES, default=EncodeStatus.ENCODING)
    is_advertise  = models.BooleanField()
    category      = models.ManyToManyField(Category, blank=True)
    hashtag       = models.ManyToManyField(Hashtag, through=VideoHashtag, blank=True)
    like          = models.ManyToManyField(User, related_name="video_like", blank=True)
    read          = models.IntegerField(default=0)
    is_published  = models.BooleanField(default=True)
    published_at  = models.DateTimeField(default=timezone.now)
    created       = models.DateTimeField(auto_now_add=True)
    updated       = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "video"
        verbose_name_plural = "01 Video"
        indexes = [
            models.Index(fields=["channel", "is_published"], name="video_channel_publish_idx"),
            models.Index(fields=["is_published", "-created"], name="video_publish_created_idx"),
        ]



# Audio
class Audio(models.Model, MediaModel):
    """Audio"""
    id            = models.BigAutoField(primary_key=True)
    ulid          = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    channel       = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="audios")
    title         = models.CharField(max_length=100)
    content       = models.TextField()
    lyric         = models.TextField()
    image         = models.ImageField(upload_to=image_upload, max_length=255, blank=True)
    audio         = models.FileField(upload_to=audio_upload, max_length=255, blank=True)
    gain          = models.FloatField(default=0)
    encode_status = models.CharField(max_length=10, choices=ENCODE_STATUS_CHOICES)
    category      = models.ManyToManyField(Category, blank=True)
    hashtag       = models.ManyToManyField(Hashtag, through=AudioHashtag, blank=True)
    like          = models.ManyToManyField(User, related_name="audio_like", blank=True)
    read          = models.IntegerField(default=0)
    is_published  = models.BooleanField(default=True)
    published_at  = models.DateTimeField(default=timezone.now)
    created       = models.DateTimeField(auto_now_add=True)
    updated       = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "audio"
        verbose_name_plural = "02 Audio"
        indexes = [
            models.Index(fields=["channel", "is_published"], name="audio_channel_publish_idx"),
            models.Index(fields=["is_published", "-created"], name="audio_publish_created_idx"),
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
class Blog(models.Model, MediaModel):
    """Blog"""
    id           = models.BigAutoField(primary_key=True)
    ulid         = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    channel      = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="blogs")
    title        = models.CharField(max_length=100)
    content      = models.TextField()
    richtext     = models.TextField()
    paid_text    = models.TextField(blank=True)
    image        = models.ImageField(upload_to=image_upload, max_length=255, blank=True)
    category     = models.ManyToManyField(Category, blank=True)
    hashtag      = models.ManyToManyField(Hashtag, through=BlogHashtag, blank=True)
    like         = models.ManyToManyField(User, related_name="blog_like", blank=True)
    read         = models.IntegerField(default=0)
    is_published = models.BooleanField(default=True)
    published_at = models.DateTimeField(default=timezone.now)
    is_promotion = models.BooleanField(default=False)
    created      = models.DateTimeField(auto_now_add=True)
    updated      = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "blog"
        verbose_name_plural = "03 Blog"
        indexes = [
            models.Index(fields=["channel", "is_published"], name="blog_channel_publish_idx"),
            models.Index(fields=["is_published", "-created"], name="blog_publish_created_idx"),
        ]


# Comic
class Comic(models.Model, MediaModel):
    """Comic"""
    id           = models.BigAutoField(primary_key=True)
    ulid         = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    channel      = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="comics")
    title        = models.CharField(max_length=100)
    content      = models.TextField()
    image        = models.ImageField(upload_to=image_upload, max_length=255, blank=True)
    free_pages   = models.IntegerField()
    category     = models.ManyToManyField(Category, blank=True)
    hashtag      = models.ManyToManyField(Hashtag, through=ComicHashtag, blank=True)
    like         = models.ManyToManyField(User, related_name="comic_like", blank=True)
    read         = models.IntegerField(default=0)
    is_published = models.BooleanField(default=True)
    published_at = models.DateTimeField(default=timezone.now)
    created      = models.DateTimeField(auto_now_add=True)
    updated      = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "comic"
        verbose_name_plural = "04 Comic"
        indexes = [
            models.Index(fields=["channel", "is_published"], name="comic_channel_publish_idx"),
            models.Index(fields=["is_published", "-created"], name="comic_publish_created_idx"),
        ]


class ComicPage(models.Model):
    """ComicPage"""
    id    = models.BigAutoField(primary_key=True)
    comic = models.ForeignKey(Comic, on_delete=models.CASCADE, related_name="comic")
    image = models.ImageField(upload_to=comic_upload, storage=comic_storage, max_length=255, blank=True)
    sequence = models.IntegerField(default=0)

    class Meta:
        db_table = "comic_page"
        verbose_name_plural = "04 ComicPage"
        constraints = [
            models.UniqueConstraint(fields=["comic", "sequence"], name="lesson_unique")
        ]


# Picture
class Picture(models.Model, MediaModel):
    """Picture"""
    id            = models.BigAutoField(primary_key=True)
    ulid          = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    channel       = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="pictures")
    title         = models.CharField(max_length=100)
    content       = models.TextField()
    image         = models.ImageField(upload_to=image_upload, max_length=255, blank=True)
    is_commercial = models.BooleanField()
    category      = models.ManyToManyField(Category, blank=True)
    hashtag       = models.ManyToManyField(Hashtag, through=PictureHashtag, blank=True)
    like          = models.ManyToManyField(User, related_name="picture_like", blank=True)
    read          = models.IntegerField(default=0)
    is_published  = models.BooleanField(default=True)
    published_at  = models.DateTimeField(default=timezone.now)
    created       = models.DateTimeField(auto_now_add=True)
    updated       = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "picture"
        verbose_name_plural = "05 Picture"
        indexes = [
            models.Index(fields=["channel", "is_published"], name="picture_channel_publish_idx"),
            models.Index(fields=["is_published", "-created"], name="picture_publish_created_idx"),
        ]


class PictureImage(models.Model):
    """PictureImage"""
    id       = models.BigAutoField(primary_key=True)
    picture  = models.ForeignKey(Picture, on_delete=models.CASCADE, related_name="images")
    image    = models.ImageField(storage=picture_storage, max_length=255)
    width    = models.IntegerField()
    height   = models.IntegerField()
    format   = models.CharField(max_length=10)
    sequence = models.IntegerField()

    class Meta:
        db_table = "picture_image"
        verbose_name_plural = "05 PictureImage"
        constraints = [
            models.UniqueConstraint(fields=["picture", "sequence"], name="picture_image_sequence_uniq"),
        ]


# Chat
class Chat(models.Model):
    """Chat"""
    id           = models.BigAutoField(primary_key=True)
    ulid         = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    channel      = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="chats")
    title        = models.CharField(max_length=100)
    content      = models.TextField()
    category     = models.ManyToManyField(Category, blank=True)
    hashtag      = models.ManyToManyField(Hashtag, through=ChatHashtag, blank=True)
    like         = models.ManyToManyField(User, related_name="chat_like", blank=True)
    read         = models.IntegerField(default=0)
    period       = models.DateField(blank=True, null=True)
    sale_period  = models.DateField(blank=True, null=True)
    is_published = models.BooleanField(default=True)
    published_at = models.DateTimeField(default=timezone.now)
    created      = models.DateTimeField(auto_now_add=True)
    updated      = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title

    @admin.display(description="like")
    def total_like(self):
        return self.like.count()

    @admin.display(description="thread")
    def thread_count(self) -> int:
        return self.message.filter(parent__isnull=True).count()

    @admin.display(description="joined")
    def joined_count(self) -> int:
        return self.message.values_list("author").distinct().count()

    def score(self):
        return int(self.read + self.like.count()*10 + self.read*self.like.count()/(self.read+1)*20)

    class Meta:
        db_table = "chat"
        verbose_name_plural = "06 Chat"
        indexes = [
            models.Index(fields=["channel", "is_published"], name="chat_channel_publish_idx"),
            models.Index(fields=["is_published", "-created"], name="chat_publish_created_idx"),
        ]
