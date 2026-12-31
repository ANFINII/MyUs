from django.db import models
from myus.utils.constants.choice import AD_TYPE_CHOICES, AD_FORMAT_CHOICES, AD_GENDER_CHOICES, AD_STATUS_CHOICES, CURRENCY_CHOICES
from myus.utils.functions.common import new_ulid
from myus.utils.functions.file import ad_image_upload, ad_video_upload
from .channel import Channel
from .payment import PaymentTransaction
from .user import User


class Advertise(models.Model):
    """Advertise"""
    id           = models.BigAutoField(primary_key=True)
    ulid         = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    author       = models.ForeignKey(User, on_delete=models.CASCADE)
    transaction  = models.ForeignKey(PaymentTransaction, on_delete=models.PROTECT, related_name="advertises", null=True, blank=True)
    title        = models.CharField(max_length=100)
    url          = models.URLField(max_length=500)
    content      = models.TextField()
    image        = models.ImageField(upload_to=ad_image_upload, max_length=255, blank=True)
    video        = models.FileField(upload_to=ad_video_upload, max_length=255, blank=True)
    type         = models.CharField(choices=AD_TYPE_CHOICES, max_length=3)
    format       = models.CharField(choices=AD_FORMAT_CHOICES, max_length=10)
    gender       = models.CharField(choices=AD_GENDER_CHOICES, max_length=10)
    status       = models.CharField(choices=AD_STATUS_CHOICES, max_length=10)
    currency     = models.CharField(choices=CURRENCY_CHOICES, max_length=3)
    price        = models.IntegerField()
    weeks        = models.IntegerField()
    play_amount  = models.IntegerField(default=0)
    click_amount = models.IntegerField(default=0)
    impression   = models.IntegerField()
    view_count   = models.IntegerField(default=0)
    is_published = models.BooleanField()
    regions      = models.JSONField()
    ages         = models.JSONField()
    ends_on      = models.DateField(blank=True, null=True)
    deleted_at   = models.DateTimeField(blank=True, null=True)
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return self.title

    class Meta:
        db_table = "advertise"
        verbose_name_plural = "08 Advertise"
        indexes = [models.Index(fields=["author", "type", "is_published"], name="ix_advertise_author_type")]


class AdvertiseShare(models.Model):
    """AdvertiseShare"""
    id              = models.BigAutoField(primary_key=True)
    user            = models.ForeignKey(User, on_delete=models.PROTECT, related_name="advertise_shares")
    external_id     = models.CharField(max_length=255, blank=True)
    month           = models.CharField(max_length=7)
    amount          = models.IntegerField()
    transfer_amount = models.IntegerField()
    transferred_at  = models.DateTimeField(blank=True, null=True)
    created_at      = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.user_id}:{self.month}:{self.amount}"

    class Meta:
        db_table = "advertise_share"
        verbose_name_plural = "08 AdvertiseShare"
        constraints = [
            models.UniqueConstraint(fields=["user", "month"], name="uq_advertise_share_user_id_month"),
        ]


class AdvertiseShareChannel(models.Model):
    """AdvertiseShareChannel"""
    id         = models.BigAutoField(primary_key=True)
    channel    = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="advertise_share_channels")
    started_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.channel_id}:{self.started_at}"

    class Meta:
        db_table = "advertise_share_channel"
        verbose_name_plural = "08 AdvertiseShareChannel"
        constraints = [
            models.UniqueConstraint(fields=["channel"], name="uq_advertise_share_channel_id"),
        ]
