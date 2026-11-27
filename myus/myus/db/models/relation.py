from django.db import models
from myus.utils.constants.choice import MEDIA_TYPE_CHOICES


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
        constraints = [models.UniqueConstraint(fields=["parent_type", "parent_id", "child_type", "child_id"], name="uq_media_relation_parent_type_parent_id_child_type_child_id")]
        indexes = [models.Index(fields=["child_type", "child_id"], name="ix_media_relation_child")]
