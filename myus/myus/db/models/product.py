from functools import reduce
from operator import or_
from myus.utils.functions.common import new_ulid
from django.db import models
from myus.utils.constants.choice import CURRENCY_CHOICES, PROVIDER_CHOICES, PRODUCT_TYPE_CHOICES, PRODUCT_STATUS_CHOICES, PRICE_TYPE_CHOICES, PRICE_INTERVAL_CHOICES
from myus.utils.enum.payment import ProductStatus
from .channel import Channel
from .media import Audio, Blog, Chat, Comic, Picture
from .user import User

PRODUCT_ITEM_OBJECTS = ["channel", "audio", "blog", "comic", "picture", "chat"]


class Product(models.Model):
    """Product"""
    id          = models.BigAutoField(primary_key=True)
    ulid        = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    owner       = models.ForeignKey(User, on_delete=models.PROTECT, related_name="products", null=True, blank=True)
    type        = models.CharField(max_length=20, choices=PRODUCT_TYPE_CHOICES)
    name        = models.CharField(max_length=50, blank=True)
    description = models.CharField(max_length=200, blank=True)
    perks       = models.JSONField()
    status      = models.CharField(max_length=20, choices=PRODUCT_STATUS_CHOICES, default=ProductStatus.ON_SALE)

    def __str__(self) -> str:
        return f"{self.type}:{self.ulid}"

    class Meta:
        db_table = "product"
        verbose_name_plural = "10 Product"

class ProductItem(models.Model):
    """ProductItem"""
    id      = models.BigAutoField(primary_key=True)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="items")
    channel = models.ForeignKey(Channel, on_delete=models.PROTECT, related_name="product_items", null=True, blank=True)
    audio   = models.ForeignKey(Audio, on_delete=models.PROTECT, related_name="product_items", null=True, blank=True)
    blog    = models.ForeignKey(Blog, on_delete=models.PROTECT, related_name="product_items", null=True, blank=True)
    comic   = models.ForeignKey(Comic, on_delete=models.PROTECT, related_name="product_items", null=True, blank=True)
    picture = models.ForeignKey(Picture, on_delete=models.PROTECT, related_name="product_items", null=True, blank=True)
    chat    = models.ForeignKey(Chat, on_delete=models.PROTECT, related_name="product_items", null=True, blank=True)

    def __str__(self) -> str:
        return f"{self.product_id}"

    class Meta:
        db_table = "product_item"
        verbose_name_plural = "10 ProductItem"
        constraints = [
            models.CheckConstraint(
                condition=reduce(or_, [models.Q(**{f"{o}__isnull": o != target for o in PRODUCT_ITEM_OBJECTS}) for target in PRODUCT_ITEM_OBJECTS]),
                name="ck_product_item_one_object",
            ),
        ]


class Price(models.Model):
    """Price"""
    id         = models.BigAutoField(primary_key=True)
    ulid       = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    product    = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="prices")
    type       = models.CharField(max_length=20, choices=PRICE_TYPE_CHOICES)
    interval   = models.CharField(max_length=10, choices=PRICE_INTERVAL_CHOICES, blank=True)
    currency   = models.CharField(max_length=3, choices=CURRENCY_CHOICES)
    amount     = models.IntegerField()
    is_active  = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.product_id}:{self.currency}:{self.amount}"

    class Meta:
        db_table = "price"
        verbose_name_plural = "10 Price"
        indexes = [
            models.Index(fields=["product", "is_active"], name="ix_price_product_active"),
        ]


class PriceExternal(models.Model):
    """PriceExternal"""
    id          = models.BigAutoField(primary_key=True)
    price       = models.ForeignKey(Price, on_delete=models.CASCADE, related_name="externals")
    external_id = models.CharField(max_length=255)
    provider    = models.CharField(max_length=20, choices=PROVIDER_CHOICES)
    created_at  = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.price_id}:{self.provider}:{self.external_id}"

    class Meta:
        db_table = "price_external"
        verbose_name_plural = "10 PriceExternal"
        constraints = [
            models.UniqueConstraint(fields=["provider", "external_id"], name="uq_price_external_provider_external_id"),
            models.UniqueConstraint(fields=["price", "provider"], name="uq_price_external_price_id_provider"),
        ]
