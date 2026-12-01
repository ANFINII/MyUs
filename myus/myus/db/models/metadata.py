from django_ulid.models import ulid
from django.db import models
from myus.utils.constants.choice import MEDIA_TYPE_CHOICES


class Category(models.Model):
    """Category"""
    id      = models.BigAutoField(primary_key=True)
    ulid    = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    jp_name = models.CharField(max_length=120)
    en_name = models.CharField(max_length=120)

    def __str__(self):
        return self.jp_name

    class Meta:
        db_table = "category"
        verbose_name_plural = "001 カテゴリー"


class NgWord(models.Model):
    """NgWord"""
    id   = models.BigAutoField(primary_key=True)
    word = models.CharField(max_length=30, unique=True)

    def __str__(self):
        return self.word

    class Meta:
        db_table = "ng_word"
        verbose_name_plural = "001 NGワード"


class Hashtag(models.Model):
    """Hashtag"""
    id   = models.BigAutoField(primary_key=True)
    ulid = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    name = models.CharField(max_length=30, unique=True)

    def __str__(self):
        return self.name

    class Meta:
        db_table = "hashtag"
        verbose_name_plural = "001 ハッシュタグ"


class VideoHashtag(models.Model):
    """VideoHashtag"""
    id       = models.BigAutoField(primary_key=True)
    video    = models.ForeignKey("Video", on_delete=models.CASCADE, related_name="video_hashtags")
    hashtag  = models.ForeignKey(Hashtag, on_delete=models.CASCADE, related_name="video_hashtags")
    sequence = models.PositiveIntegerField()

    class Meta:
        db_table = "video_hashtag"
        constraints = [
            models.UniqueConstraint(fields=["video", "hashtag"], name="uq_video_hashtag_video_id_hashtag_id"),
        ]
        ordering = ["sequence"]


class AudioHashtag(models.Model):
    """AudioHashtag"""
    id       = models.BigAutoField(primary_key=True)
    audio    = models.ForeignKey("Audio", on_delete=models.CASCADE, related_name="audio_hashtags")
    hashtag  = models.ForeignKey(Hashtag, on_delete=models.CASCADE, related_name="audio_hashtags")
    sequence = models.PositiveIntegerField()

    class Meta:
        db_table = "audio_hashtag"
        constraints = [
            models.UniqueConstraint(fields=["audio", "hashtag"], name="uq_audio_hashtag_audio_id_hashtag_id"),
        ]
        ordering = ["sequence"]


class BlogHashtag(models.Model):
    """BlogHashtag"""
    id       = models.BigAutoField(primary_key=True)
    blog     = models.ForeignKey("Blog", on_delete=models.CASCADE, related_name="blog_hashtags")
    hashtag  = models.ForeignKey(Hashtag, on_delete=models.CASCADE, related_name="blog_hashtags")
    sequence = models.PositiveIntegerField()

    class Meta:
        db_table = "blog_hashtag"
        constraints = [
            models.UniqueConstraint(fields=["blog", "hashtag"], name="uq_blog_hashtag_blog_id_hashtag_id"),
        ]
        ordering = ["sequence"]


class ComicHashtag(models.Model):
    """ComicHashtag"""
    id       = models.BigAutoField(primary_key=True)
    comic    = models.ForeignKey("Comic", on_delete=models.CASCADE, related_name="comic_hashtags")
    hashtag  = models.ForeignKey(Hashtag, on_delete=models.CASCADE, related_name="comic_hashtags")
    sequence = models.PositiveIntegerField()

    class Meta:
        db_table = "comic_hashtag"
        constraints = [
            models.UniqueConstraint(fields=["comic", "hashtag"], name="uq_comic_hashtag_comic_id_hashtag_id"),
        ]
        ordering = ["sequence"]


class PictureHashtag(models.Model):
    """PictureHashtag"""
    id       = models.BigAutoField(primary_key=True)
    picture  = models.ForeignKey("Picture", on_delete=models.CASCADE, related_name="picture_hashtags")
    hashtag  = models.ForeignKey(Hashtag, on_delete=models.CASCADE, related_name="picture_hashtags")
    sequence = models.PositiveIntegerField()

    class Meta:
        db_table = "picture_hashtag"
        constraints = [
            models.UniqueConstraint(fields=["picture", "hashtag"], name="uq_picture_hashtag_picture_id_hashtag_id"),
        ]
        ordering = ["sequence"]


class ChatHashtag(models.Model):
    """ChatHashtag"""
    id       = models.BigAutoField(primary_key=True)
    chat     = models.ForeignKey("Chat", on_delete=models.CASCADE, related_name="chat_hashtags")
    hashtag  = models.ForeignKey(Hashtag, on_delete=models.CASCADE, related_name="chat_hashtags")
    sequence = models.PositiveIntegerField()

    class Meta:
        db_table = "chat_hashtag"
        constraints = [
            models.UniqueConstraint(fields=["chat", "hashtag"], name="uq_chat_hashtag_chat_id_hashtag_id"),
        ]
        ordering = ["sequence"]


class MediaRelation(models.Model):
    """MediaRelation"""
    id          = models.BigAutoField(primary_key=True)
    parent_type = models.CharField(max_length=7, choices=MEDIA_TYPE_CHOICES)
    parent_id   = models.PositiveBigIntegerField()
    child_type  = models.CharField(max_length=7, choices=MEDIA_TYPE_CHOICES)
    child_id    = models.PositiveBigIntegerField()
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "media_relation"
        verbose_name_plural = "07 MediaRelation"
        constraints = [models.UniqueConstraint(fields=["parent_type", "parent_id", "child_type", "child_id"], name="uq_media_relation_parent_child")]
        indexes = [models.Index(fields=["child_type", "child_id"], name="ix_media_relation_child")]
