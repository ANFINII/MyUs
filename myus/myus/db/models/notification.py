from django_ulid.models import ulid
from django.contrib import admin
from django.db import models
from .comment import Comment
from .media import Video, Audio, Blog, Comic, Picture, Chat
from .message import Message
from .user import User
from .users import Follow


notification_type_model = {
    "video"  : Video,
    "audio"  : Audio,
    "blog"   : Blog,
    "comic"  : Comic,
    "picture": Picture,
    "chat"   : Chat,
    "follow" : Follow,
    "comment": Comment,
    "message": Message,
}


class Notification(models.Model):
    """Notification"""
    id          = models.BigAutoField(primary_key=True)
    ulid        = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    sender      = models.ForeignKey(User, related_name="sender", on_delete=models.CASCADE)
    receiver    = models.ForeignKey(User, related_name="receiver", on_delete=models.CASCADE, null=True)
    type_no     = models.IntegerField()
    type_name   = models.CharField(max_length=7)
    object_id   = models.PositiveBigIntegerField()
    object_type = models.CharField(max_length=7)
    confirmed   = models.ManyToManyField(User, related_name="confirmed", blank=True)
    deleted     = models.ManyToManyField(User, related_name="deleted", blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return str(self.type_name)

    @admin.display(description="title")
    def title(self):
        object_type = self.object_type.lower()
        model = notification_type_model[object_type]
        obj = model._default_manager.get(id=self.object_id)
        return obj

    @admin.display(description="confirmed")
    def confirmed_count(self):
        return self.confirmed.count()

    @admin.display(description="deleted")
    def deleted_count(self):
        return self.deleted.count()

    class Meta:
        db_table = "notification"
        verbose_name_plural = "11 通知確認"
        indexes = [
            models.Index(fields=["sender", "receiver"], name="ix_notification_sender"),
            models.Index(fields=["type_no", "object_id"], name="ix_notification_type_object"),
            models.Index(fields=["receiver", "-created_at"], name="ix_notification_receiver"),
        ]
