from django.db import models
from .media import Video
from .user import User


class WatchLater(models.Model):
    """WatchLater"""
    id         = models.BigAutoField(primary_key=True)
    user       = models.ForeignKey(User, on_delete=models.CASCADE)
    video      = models.ForeignKey(Video, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user} : {self.video}"

    class Meta:
        db_table = "watch_later"
        verbose_name_plural = "01 WatchLater"
        indexes = [models.Index(fields=["user", "-created_at"], name="ix_watch_later_user_created")]
        constraints = [models.UniqueConstraint(fields=["user", "video"], name="uq_watch_later_user_id_video_id")]
