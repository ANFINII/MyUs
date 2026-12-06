from django.db import models
from myus.utils.functions.common import new_ulid
from myus.utils.constants.choice import AI_PROVIDER_CHOICES, ANALYTICS_AI_TARGET_CHOICES, ANALYTICS_OBJECT_TYPE_CHOICES, ANALYTICS_METRIC_CHOICES, ANALYTICS_SOURCE_CHOICES
from .channel import Channel
from .metadata import Category
from .user import User


class Analytics(models.Model):
    """Analytics"""
    id           = models.BigAutoField(primary_key=True)
    owner        = models.ForeignKey(User, on_delete=models.CASCADE, related_name="analytics")
    channel      = models.ForeignKey(Channel, on_delete=models.CASCADE, blank=True, null=True)
    category     = models.ForeignKey(Category, on_delete=models.SET_NULL, blank=True, null=True)
    object_type  = models.CharField(max_length=20, choices=ANALYTICS_OBJECT_TYPE_CHOICES)
    object_id    = models.BigIntegerField()
    published_at = models.DateTimeField()
    deleted_at   = models.DateTimeField(blank=True, null=True)

    def __str__(self) -> str:
        return f"{self.object_type}:{self.object_id}"

    class Meta:
        db_table = "analytics"
        verbose_name_plural = "12 Analytics"
        constraints = [
            models.UniqueConstraint(fields=["object_type", "object_id"], name="uq_analytics_object_type_object_id"),
        ]
        indexes = [
            models.Index(fields=["owner", "object_type"], name="ix_analytics_owner_type"),
            models.Index(fields=["channel"], name="ix_analytics_channel"),
        ]


class AnalyticsDaily(models.Model):
    """AnalyticsDaily"""
    id         = models.BigAutoField(primary_key=True)
    analytics  = models.ForeignKey(Analytics, on_delete=models.CASCADE, related_name="dailies")
    metric     = models.CharField(max_length=20, choices=ANALYTICS_METRIC_CHOICES)
    source     = models.CharField(max_length=20, choices=ANALYTICS_SOURCE_CHOICES, blank=True)
    position   = models.PositiveSmallIntegerField()
    count      = models.IntegerField(default=0)
    counted_on = models.DateField()

    def __str__(self) -> str:
        return f"{self.analytics}:{self.metric}:{self.counted_on}"

    class Meta:
        db_table = "analytics_daily"
        verbose_name_plural = "12 AnalyticsDaily"
        constraints = [
            models.UniqueConstraint(fields=["analytics", "metric", "source", "position", "counted_on"], name="uq_analytics_daily_analytics_metric_source_position_counted_on"),
        ]
        indexes = [
            models.Index(fields=["analytics", "counted_on"], name="ix_analytics_daily_counted"),
        ]


class AnalyticsViewer(models.Model):
    """AnalyticsViewer"""
    id        = models.BigAutoField(primary_key=True)
    analytics = models.ForeignKey(Analytics, on_delete=models.CASCADE, related_name="viewers")
    user      = models.ForeignKey(User, on_delete=models.CASCADE)
    viewed_on = models.DateField()

    def __str__(self) -> str:
        return f"{self.analytics} : {self.user}"

    class Meta:
        db_table = "analytics_viewer"
        verbose_name_plural = "12 AnalyticsViewer"
        constraints = [models.UniqueConstraint(fields=["analytics", "user", "viewed_on"], name="uq_analytics_viewer_analytics_user_viewed_on")]
        indexes = [models.Index(fields=["analytics", "viewed_on"], name="ix_analytics_viewer_viewed")]


class AnalyticsAiHistory(models.Model):
    """AnalyticsAiHistory"""
    id         = models.BigAutoField(primary_key=True)
    ulid       = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    user       = models.ForeignKey(User, on_delete=models.CASCADE)
    target     = models.CharField(max_length=20, choices=ANALYTICS_AI_TARGET_CHOICES)
    media_ulid = models.CharField(max_length=26, blank=True)
    provider   = models.CharField(max_length=20, choices=AI_PROVIDER_CHOICES)
    model      = models.CharField(max_length=50)
    text       = models.TextField()
    created_at = models.DateTimeField()

    def __str__(self) -> str:
        return f"{self.user} : {self.target}"

    class Meta:
        db_table = "analytics_ai_history"
        verbose_name_plural = "12 AnalyticsAiHistory"
        indexes = [models.Index(fields=["user", "target", "media_ulid", "-created_at"], name="ix_analytics_ai_history_user")]
