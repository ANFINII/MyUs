from django_ulid.models import ulid
from django.db import models
from myus.utils.functions.file import avatar_upload
from .user import User


class Channel(models.Model):
    """Channel"""
    img              = "../static/img/user_icon.png"
    id               = models.BigAutoField(primary_key=True)
    ulid             = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    owner            = models.ForeignKey(User, on_delete=models.CASCADE, related_name="owner")
    avatar           = models.ImageField(upload_to=avatar_upload, max_length=255, default=img, blank=True)
    name             = models.CharField(max_length=100)
    description      = models.TextField(blank=True)
    is_default       = models.BooleanField()
    subscriber_count = models.IntegerField(default=0)
    created_at       = models.DateTimeField(auto_now_add=True)
    updated_at       = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name

    class Meta:
        db_table = "channel"
        verbose_name_plural = "Channel"
        indexes = [models.Index(fields=["owner", "is_default"], name="channel_owner_default_idx")]
