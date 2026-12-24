from myus.utils.functions.common import new_ulid
from django.db import models
from myus.utils.functions.file import avatar_upload
from .user import User


class Channel(models.Model):
    """Channel"""
    img                 = "../static/img/user_icon.png"
    id                  = models.BigAutoField(primary_key=True)
    ulid                = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    owner               = models.ForeignKey(User, on_delete=models.CASCADE, related_name="owner")
    avatar              = models.ImageField(upload_to=avatar_upload, max_length=255, default=img, blank=True)
    name                = models.CharField(max_length=100)
    description         = models.TextField(blank=True)
    subscriber_count    = models.IntegerField(default=0)
    is_default          = models.BooleanField()
    ad_share_started_at = models.DateTimeField(blank=True, null=True)
    archived_at         = models.DateTimeField(blank=True, null=True)
    created_at          = models.DateTimeField(auto_now_add=True)
    updated_at          = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return self.name

    class Meta:
        db_table = "channel"
        verbose_name_plural = "02 Channel"
        indexes = [models.Index(fields=["owner", "is_default"], name="ix_channel_owner_default")]


class Subscribe(models.Model):
    """Subscribe"""
    id         = models.BigAutoField(primary_key=True)
    user       = models.ForeignKey(User, on_delete=models.CASCADE)
    channel    = models.ForeignKey(Channel, on_delete=models.CASCADE)
    is_active  = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.user} : {self.channel}"

    class Meta:
        db_table = "subscribe"
        verbose_name_plural = "02 Subscribe"
        indexes = [
            models.Index(fields=["user"], name="ix_subscribe_user"),
            models.Index(fields=["channel"], name="ix_subscribe_channel"),
        ]
        constraints = [
            models.UniqueConstraint(fields=["user", "channel"], name="uq_subscribe_user_id_channel_id"),
        ]

