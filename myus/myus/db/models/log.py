from django.db import models
from myus.utils.constants.choice import AD_LOG_SOURCE_CHOICES, AD_LOG_TYPE_CHOICES
from .advertise import Advertise
from .analytics import Analytics
from .metadata import Category
from .user import User


class AccessLog(models.Model):
    """AccessLog"""
    id         = models.BigAutoField(primary_key=True)
    type       = models.CharField(max_length=10)
    type_id    = models.BigIntegerField()
    ip_address = models.GenericIPAddressField()
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return str(self.ip_address)

    class Meta:
        db_table = "access_log"
        verbose_name_plural = "13 AccessLog"
        indexes = [models.Index(fields=["type", "type_id", "ip_address"], name="ix_access_log_type_ip_address")]


class ViewLog(models.Model):
    """ViewLog"""
    id         = models.BigAutoField(primary_key=True)
    category   = models.ForeignKey(Category, on_delete=models.SET_NULL, blank=True, null=True)
    media_type = models.CharField(max_length=10)
    region     = models.CharField(max_length=10, blank=True, null=True)
    created_at = models.DateTimeField()

    def __str__(self) -> str:
        return str(self.media_type)

    class Meta:
        db_table = "view_log"
        verbose_name_plural = "13 ViewLog"
        indexes = [models.Index(fields=["created_at"], name="ix_view_log_created")]


class AdvertiseLog(models.Model):
    """AdvertiseLog"""
    id         = models.BigAutoField(primary_key=True)
    advertise  = models.ForeignKey(Advertise, on_delete=models.PROTECT)
    analytics  = models.ForeignKey(Analytics, on_delete=models.CASCADE)
    user       = models.ForeignKey(User, on_delete=models.SET_NULL, blank=True, null=True)
    type       = models.CharField(max_length=10, choices=AD_LOG_TYPE_CHOICES)
    source     = models.CharField(max_length=10, choices=AD_LOG_SOURCE_CHOICES)
    ip_address = models.GenericIPAddressField()
    amount     = models.IntegerField()
    created_at = models.DateTimeField()

    def __str__(self) -> str:
        return f"{self.analytics}:{self.type}"

    class Meta:
        db_table = "advertise_log"
        verbose_name_plural = "13 AdvertiseLog"
        indexes = [
            models.Index(fields=["advertise", "analytics", "ip_address", "created_at"], name="ix_advertise_log_analytics"),
            models.Index(fields=["ip_address", "created_at"], name="ix_advertise_log_ip_address"),
        ]
