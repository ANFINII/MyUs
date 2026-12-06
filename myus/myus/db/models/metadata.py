from myus.utils.functions.common import new_ulid
from django.db import models
from myus.utils.constants.choice import MEDIA_TYPE_CHOICES


class Category(models.Model):
    """Category"""
    id      = models.BigAutoField(primary_key=True)
    ulid    = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    jp_name = models.CharField(max_length=120)
    en_name = models.CharField(max_length=120)

    def __str__(self) -> str:
        return self.jp_name

    class Meta:
        db_table = "category"
        verbose_name_plural = "04 Category"


class Hashtag(models.Model):
    """Hashtag"""
    id   = models.BigAutoField(primary_key=True)
    ulid = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    name = models.CharField(max_length=30, unique=True)

    def __str__(self) -> str:
        return self.name

    class Meta:
        db_table = "hashtag"
        verbose_name_plural = "04 Hashtag"


class MediaHashtag(models.Model):
    """MediaHashtag"""
    id         = models.BigAutoField(primary_key=True)
    media_type = models.CharField(max_length=7, choices=MEDIA_TYPE_CHOICES)
    object_id  = models.PositiveBigIntegerField()
    hashtag    = models.ForeignKey(Hashtag, on_delete=models.CASCADE, related_name="media_hashtags")
    sequence   = models.PositiveIntegerField()

    class Meta:
        db_table = "media_hashtag"
        verbose_name_plural = "04 MediaHashtag"
        constraints = [models.UniqueConstraint(fields=["media_type", "object_id", "hashtag"], name="uq_media_hashtag_media_type_object_id_hashtag_id")]
        indexes = [models.Index(fields=["media_type", "object_id", "sequence"], name="ix_media_hashtag_object")]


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
        verbose_name_plural = "04 MediaRelation"
        constraints = [models.UniqueConstraint(fields=["parent_type", "parent_id", "child_type", "child_id"], name="uq_media_relation_parent_child")]
        indexes = [models.Index(fields=["child_type", "child_id"], name="ix_media_relation_child")]
