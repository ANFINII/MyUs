from django.db import models
from myus.utils.constants.choice import LIVE_STOP_REASON_CHOICES
from myus.utils.enum.media import LiveStopReason
from .channel import Channel
from .user import User


class Live(models.Model):
    """Live"""
    id              = models.BigAutoField(primary_key=True)
    channel         = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="lives")
    channel_arn     = models.CharField(max_length=200)
    ingest_endpoint = models.CharField(max_length=200)
    playback_url    = models.CharField(max_length=500)
    stream_id       = models.CharField(max_length=100, default="", blank=True)
    stop_reason     = models.CharField(max_length=10, choices=LIVE_STOP_REASON_CHOICES, default=LiveStopReason.NONE, blank=True)
    viewer_count    = models.IntegerField(default=0)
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
        verbose_name_plural = "15 Live"
        indexes = [
            models.Index(fields=["channel_arn"], name="ix_live_channel_arn"),
            models.Index(fields=["ended_at", "archived_at"], name="ix_live_ended_archived"),
        ]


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
        verbose_name_plural = "15 LiveUsage"
        constraints = [
            models.UniqueConstraint(fields=["user", "month_on"], name="uq_live_usage_user_id_month_on"),
        ]


# Audio
