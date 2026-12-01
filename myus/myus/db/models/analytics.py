from django.db import models
from myus.utils.constants.choice import ANALYTICS_OBJECT_TYPE_CHOICES, ANALYTICS_METRIC_CHOICES, ANALYTICS_SOURCE_CHOICES
from .metadata import Category
from .user import User


class AnalyticsCount(models.Model):
    """AnalyticsCount"""
    id          = models.BigAutoField(primary_key=True)
    owner       = models.ForeignKey(User, on_delete=models.CASCADE, related_name="analytics_counts")
    object_type = models.CharField(max_length=20, choices=ANALYTICS_OBJECT_TYPE_CHOICES)
    object_id   = models.BigIntegerField()
    metric      = models.CharField(max_length=20, choices=ANALYTICS_METRIC_CHOICES)
    source      = models.CharField(max_length=20, choices=ANALYTICS_SOURCE_CHOICES, blank=True)
    position    = models.PositiveSmallIntegerField()
    count       = models.IntegerField(default=0)
    counted_on  = models.DateField()

    def __str__(self):
        return f"{self.object_type}:{self.object_id}:{self.metric}:{self.counted_on}"

    class Meta:
        db_table = "analytics_count"
        verbose_name_plural = "002 AnalyticsCount"
        constraints = [
            models.UniqueConstraint(fields=["object_type", "object_id", "metric", "source", "position", "counted_on"], name="uq_analytics_count_object_metric_source_position_counted_on"),
        ]
        indexes = [
            models.Index(fields=["owner", "counted_on"], name="ix_analytics_count_owner"),
        ]


class AccessLog(models.Model):
    """AccessLog"""
    id         = models.BigAutoField(primary_key=True)
    ip_address = models.GenericIPAddressField()
    type       = models.CharField(max_length=10)
    type_id    = models.BigIntegerField()
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return str(self.ip_address)

    class Meta:
        db_table = "access_log"
        verbose_name_plural = "002 Access Log"
        indexes = [models.Index(fields=["ip_address", "type", "type_id"], name="ix_access_log_ip_address_type")]


class ViewLog(models.Model):
    """ViewLog"""
    id         = models.BigAutoField(primary_key=True)
    category   = models.ForeignKey(Category, on_delete=models.SET_NULL, blank=True, null=True)
    media_type = models.CharField(max_length=10)
    region     = models.CharField(max_length=10, blank=True, null=True)
    created_at = models.DateTimeField()

    def __str__(self):
        return str(self.media_type)

    class Meta:
        db_table = "view_log"
        verbose_name_plural = "002 View Log"
        indexes = [models.Index(fields=["created_at"], name="ix_view_log_created")]
