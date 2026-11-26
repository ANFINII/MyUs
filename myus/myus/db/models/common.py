from django_ulid.models import ulid
from django.db import models
from myus.utils.constants.choice import ADVERTISE_TYPE_CHOICES, ADVERTISE_STATUS_CHOICES, ADVERTISE_FORMAT_CHOICES, CURRENCY_CHOICES
from myus.utils.enum.advertise import AdvertiseType
from myus.utils.functions.file import advertise_image_upload, advertise_video_upload
from .master import Category
from .user import User


class AccessLog(models.Model):
    """AccessLog"""
    id         = models.BigAutoField(primary_key=True)
    ip_address = models.GenericIPAddressField()
    type       = models.CharField(max_length=10)
    type_id    = models.BigIntegerField()
    updated    = models.DateTimeField(auto_now=True)

    def __str__(self):
        return str(self.ip_address)

    class Meta:
        db_table = "access_log"
        verbose_name_plural = "002 Access Log"
        indexes = [models.Index(fields=["ip_address", "type", "type_id"], name="ip_address_type_idx")]


class MediaView(models.Model):
    """MediaView"""
    id         = models.BigAutoField(primary_key=True)
    media_type = models.CharField(max_length=10)
    category   = models.ForeignKey(Category, on_delete=models.SET_NULL, blank=True, null=True)
    region     = models.CharField(max_length=10, blank=True, null=True)
    created    = models.DateTimeField()

    def __str__(self):
        return str(self.media_type)

    class Meta:
        db_table = "media_view"
        verbose_name_plural = "002 Media View"
        indexes = [models.Index(fields=["created"], name="media_view_created_idx")]


class Advertise(models.Model):
    """Advertise"""
    id             = models.BigAutoField(primary_key=True)
    ulid           = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    author         = models.ForeignKey(User, on_delete=models.CASCADE)
    transaction_id = models.BigIntegerField()
    title          = models.CharField(max_length=100)
    url            = models.URLField(max_length=500)
    content        = models.TextField()
    image          = models.ImageField(upload_to=advertise_image_upload, max_length=255, blank=True)
    video          = models.FileField(upload_to=advertise_video_upload, max_length=255, blank=True)
    read           = models.IntegerField(default=0)
    impression     = models.IntegerField()
    type           = models.CharField(choices=ADVERTISE_TYPE_CHOICES, max_length=3, default=AdvertiseType.ONE)
    status         = models.CharField(choices=ADVERTISE_STATUS_CHOICES, max_length=10)
    format         = models.CharField(choices=ADVERTISE_FORMAT_CHOICES, max_length=10)
    weeks          = models.IntegerField()
    price          = models.IntegerField()
    currency       = models.CharField(choices=CURRENCY_CHOICES, max_length=3)
    regions        = models.JSONField()
    period         = models.DateField(blank=True, null=True)
    is_published   = models.BooleanField(default=True)
    created        = models.DateTimeField(auto_now_add=True)
    updated        = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title

    class Meta:
        db_table = "advertise"
        verbose_name_plural = "12 広告設定"
        indexes = [models.Index(fields=["author", "is_published", "type"], name="advertise_author_pub_type_idx")]
