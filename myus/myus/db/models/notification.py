from django.contrib import admin
from django.db import models
from myus.utils.functions.common import new_ulid
from .interaction import Message, Comment, Quip
from .media import Video, Audio, Blog, Comic, Picture, Chat
from .product import Price
from .user import User, Follow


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
    "quip"   : Quip,
    "price"  : Price,
}


class Notification(models.Model):
    """Notification"""
    id          = models.BigAutoField(primary_key=True)
    ulid        = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    sender      = models.ForeignKey(User, related_name="sender", on_delete=models.CASCADE)
    receiver    = models.ForeignKey(User, related_name="receiver", on_delete=models.CASCADE, blank=True, null=True)
    object_type = models.CharField(max_length=7)
    object_id   = models.PositiveBigIntegerField()
    type_no     = models.IntegerField()
    type_name   = models.CharField(max_length=20)
    confirmed   = models.ManyToManyField(User, related_name="confirmed", blank=True)
    deleted     = models.ManyToManyField(User, related_name="deleted", blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return str(self.type_name)

    @admin.display(description="title")
    def title(self) -> models.Model:
        object_type = self.object_type.lower()
        model = notification_type_model[object_type]
        obj = model._default_manager.get(id=self.object_id)
        return obj

    @admin.display(description="confirmed")
    def confirmed_count(self) -> int:
        return self.confirmed.count()

    @admin.display(description="deleted")
    def deleted_count(self) -> int:
        return self.deleted.count()

    class Meta:
        db_table = "notification"
        verbose_name_plural = "09 Notification"
        indexes = [
            models.Index(fields=["sender", "receiver"], name="ix_notification_sender"),
            models.Index(fields=["type_no", "object_id"], name="ix_notification_type_object"),
            models.Index(fields=["receiver", "-created_at"], name="ix_notification_receiver"),
        ]
