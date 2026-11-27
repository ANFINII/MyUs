from django.db import models
from .channel import Channel
from .user import User


class Subscribe(models.Model):
    """Subscribe"""
    id           = models.BigAutoField(primary_key=True)
    user         = models.ForeignKey(User, on_delete=models.CASCADE)
    channel      = models.ForeignKey(Channel, on_delete=models.CASCADE)
    is_subscribe = models.BooleanField(default=True)
    created_at   = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user} : {self.channel}"

    class Meta:
        db_table = "subscribe"
        verbose_name_plural = "11 チャンネル登録"
        indexes = [
            models.Index(fields=["user"], name="ix_subscribe_user"),
            models.Index(fields=["channel"], name="ix_subscribe_channel"),
        ]
        constraints = [
            models.UniqueConstraint(fields=["user", "channel"], name="uq_subscribe_user_id_channel_id"),
        ]
