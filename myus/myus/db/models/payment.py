import datetime
from functools import reduce
from operator import or_
from django_ulid.models import ulid
from django.db import models
from myus.utils.constants.choice import CURRENCY_CHOICES, PROVIDER_CHOICES, PRODUCT_TYPE_CHOICES, PRODUCT_STATUS_CHOICES, PRICE_TYPE_CHOICES, PRICE_INTERVAL_CHOICES, PAYMENT_STATUS_CHOICES, LEDGER_ENTRY_TYPE_CHOICES, PAYOUT_STATUS_CHOICES, SUBSCRIPTION_STATUS_CHOICES, WEBHOOK_EVENT_TYPE_CHOICES
from myus.utils.enum.payment import ProductStatus, SubscriptionStatus, PaymentStatus, PayoutStatus
from .channel import Channel
from .media import Audio, Blog, Chat, Comic, Picture
from .user import User

DATETIME_MIN = datetime.datetime.min.replace(tzinfo=datetime.timezone.utc)


class PaymentEvent(models.Model):
    """PaymentEvent"""
    id           = models.BigAutoField(primary_key=True)
    event_type   = models.CharField(max_length=30, choices=WEBHOOK_EVENT_TYPE_CHOICES)
    event_id     = models.CharField(max_length=255)
    external_id  = models.CharField(max_length=255)
    provider     = models.CharField(max_length=20, choices=PROVIDER_CHOICES)
    payload      = models.TextField(blank=True)
    content      = models.TextField(blank=True)
    last_error   = models.TextField(blank=True)
    attempts     = models.PositiveIntegerField(default=0)
    occurred_at  = models.DateTimeField()
    processed_at = models.DateTimeField(default=DATETIME_MIN)
    created_at   = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.provider}:{self.event_id}:{self.event_type}"

    class Meta:
        db_table = "payment_event"
        verbose_name_plural = "09 PaymentEvent"
        constraints = [
            models.UniqueConstraint(fields=["provider", "event_id"], name="uq_payment_event_provider_event_id"),
        ]
        indexes = [
            models.Index(fields=["external_id", "occurred_at"], name="ix_payment_event_external"),
            models.Index(fields=["processed_at", "occurred_at"], name="ix_payment_event_processed"),
        ]


class PaymentCustomer(models.Model):
    """PaymentCustomer"""
    id          = models.BigAutoField(primary_key=True)
    user        = models.ForeignKey(User, on_delete=models.PROTECT, related_name="payment_customers")
    external_id = models.CharField(max_length=255)
    provider    = models.CharField(max_length=20, choices=PROVIDER_CHOICES)
    created_at  = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user_id}:{self.provider}:{self.external_id}"

    class Meta:
        db_table = "payment_customer"
        verbose_name_plural = "09 PaymentCustomer"
        constraints = [
            models.UniqueConstraint(fields=["provider", "external_id"], name="uq_payment_customer_provider_external_id"),
            models.UniqueConstraint(fields=["user", "provider"], name="uq_payment_customer_user_id_provider"),
        ]


class PaymentSeller(models.Model):
    """PaymentSeller"""
    id          = models.BigAutoField(primary_key=True)
    user        = models.ForeignKey(User, on_delete=models.PROTECT, related_name="payment_sellers")
    external_id = models.CharField(max_length=255)
    provider    = models.CharField(max_length=20, choices=PROVIDER_CHOICES)
    is_enabled  = models.BooleanField(default=False)
    created_at  = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user_id}:{self.provider}:{self.external_id}"

    class Meta:
        db_table = "payment_seller"
        verbose_name_plural = "09 PaymentSeller"
        constraints = [
            models.UniqueConstraint(fields=["provider", "external_id"], name="uq_payment_seller_provider_external_id"),
            models.UniqueConstraint(fields=["user", "provider"], name="uq_payment_seller_user_id_provider"),
        ]


class Subscription(models.Model):
    """Subscription"""
    id               = models.BigAutoField(primary_key=True)
    payment_customer = models.ForeignKey(PaymentCustomer, on_delete=models.PROTECT, related_name="subscriptions")
    external_id      = models.CharField(max_length=255)
    price            = models.ForeignKey("Price", on_delete=models.PROTECT, related_name="subscriptions", null=True, blank=True)
    status           = models.CharField(max_length=20, choices=SUBSCRIPTION_STATUS_CHOICES, default=SubscriptionStatus.INCOMPLETE)
    started_at       = models.DateTimeField()
    period_ends_at   = models.DateTimeField()
    canceled_at      = models.DateTimeField(default=DATETIME_MIN)
    last_event_at    = models.DateTimeField(default=DATETIME_MIN)

    def __str__(self):
        return f"{self.payment_customer_id}:{self.external_id}:{self.status}"

    class Meta:
        db_table = "subscription"
        verbose_name_plural = "09 Subscription"
        constraints = [
            models.UniqueConstraint(fields=["payment_customer", "external_id"], name="uq_subscription_payment_customer_id_external_id"),
        ]
        indexes = [
            models.Index(fields=["external_id"], name="ix_subscription_external"),
        ]


class PaymentTransaction(models.Model):
    """PaymentTransaction"""
    id               = models.BigAutoField(primary_key=True)
    payment_customer = models.ForeignKey(PaymentCustomer, on_delete=models.PROTECT, related_name="payment_transactions")
    subscription     = models.ForeignKey(Subscription, on_delete=models.PROTECT, related_name="payment_transactions", null=True, blank=True)
    price            = models.ForeignKey("Price", on_delete=models.PROTECT, related_name="payment_transactions", null=True, blank=True)
    seller           = models.ForeignKey(User, on_delete=models.PROTECT, related_name="sold_transactions", null=True, blank=True)
    external_id      = models.CharField(max_length=255)
    receipt_number   = models.CharField(max_length=30, blank=True)
    status           = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default=PaymentStatus.PENDING)
    currency         = models.CharField(max_length=3, choices=CURRENCY_CHOICES)
    tax_rate         = models.IntegerField()
    paid_at          = models.DateTimeField(default=DATETIME_MIN)
    last_event_at    = models.DateTimeField(default=DATETIME_MIN)

    def __str__(self):
        return f"{self.payment_customer_id}:{self.external_id}:{self.status}"

    class Meta:
        db_table = "payment_transaction"
        verbose_name_plural = "09 PaymentTransaction"
        constraints = [
            models.UniqueConstraint(fields=["payment_customer", "external_id"], name="uq_payment_transaction_payment_customer_id_external_id"),
        ]
        indexes = [
            models.Index(fields=["external_id"], name="ix_payment_tx_external"),
            models.Index(fields=["paid_at"], name="ix_payment_transaction_paid"),
        ]


class PaymentPayout(models.Model):
    """PaymentPayout"""
    id            = models.BigAutoField(primary_key=True)
    external_id   = models.CharField(max_length=255)
    provider      = models.CharField(max_length=20, choices=PROVIDER_CHOICES)
    status        = models.CharField(max_length=20, choices=PAYOUT_STATUS_CHOICES, default=PayoutStatus.PENDING)
    currency      = models.CharField(max_length=3, choices=CURRENCY_CHOICES)
    amount        = models.IntegerField()
    arrives_at    = models.DateTimeField()
    last_event_at = models.DateTimeField(default=DATETIME_MIN)

    def __str__(self):
        return f"{self.provider}:{self.external_id}:{self.status}"

    class Meta:
        db_table = "payment_payout"
        verbose_name_plural = "09 PaymentPayout"
        constraints = [
            models.UniqueConstraint(fields=["provider", "external_id"], name="uq_payment_payout_provider_external_id"),
        ]
        indexes = [
            models.Index(fields=["arrives_at"], name="ix_payment_payout_arrives"),
        ]


class PaymentLedgerEntry(models.Model):
    """PaymentLedgerEntry"""
    id          = models.BigAutoField(primary_key=True)
    transaction = models.ForeignKey(PaymentTransaction, on_delete=models.PROTECT, related_name="ledger_entries")
    payout      = models.ForeignKey(PaymentPayout, on_delete=models.PROTECT, related_name="ledger_entries", null=True, blank=True)
    event       = models.ForeignKey(PaymentEvent, on_delete=models.PROTECT, related_name="ledger_entries")
    external_id = models.CharField(max_length=255)
    entry_type  = models.CharField(max_length=20, choices=LEDGER_ENTRY_TYPE_CHOICES)
    amount      = models.IntegerField()
    tax_amount  = models.IntegerField()
    occurred_at = models.DateTimeField()
    created_at  = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.transaction_id}:{self.entry_type}:{self.amount}"

    class Meta:
        db_table = "payment_ledger_entry"
        verbose_name_plural = "09 PaymentLedgerEntry"
        constraints = [
            models.UniqueConstraint(fields=["transaction", "external_id", "entry_type"], name="uq_payment_ledger_entry_transaction_id_external_id_entry_type"),
        ]
        indexes = [
            models.Index(fields=["occurred_at"], name="ix_payment_ledger_occurred"),
        ]


class Product(models.Model):
    """Product"""
    id        = models.BigAutoField(primary_key=True)
    ulid      = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    owner     = models.ForeignKey(User, on_delete=models.PROTECT, related_name="products", null=True, blank=True)
    type      = models.CharField(max_length=20, choices=PRODUCT_TYPE_CHOICES)
    name      = models.CharField(max_length=50, blank=True)
    status    = models.CharField(max_length=20, choices=PRODUCT_STATUS_CHOICES, default=ProductStatus.ON_SALE)

    def __str__(self):
        return f"{self.type}:{self.ulid}"

    class Meta:
        db_table = "product"
        verbose_name_plural = "09 Product"


PRODUCT_ITEM_OBJECTS = ["channel", "audio", "blog", "comic", "picture", "chat"]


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

    def __str__(self):
        return f"{self.product_id}"

    class Meta:
        db_table = "product_item"
        verbose_name_plural = "09 ProductItem"
        constraints = [
            models.CheckConstraint(
                condition=reduce(or_, [models.Q(**{f"{o}__isnull": o != target for o in PRODUCT_ITEM_OBJECTS}) for target in PRODUCT_ITEM_OBJECTS]),
                name="ck_product_item_one_object",
            ),
        ]


class Price(models.Model):
    """Price"""
    id         = models.BigAutoField(primary_key=True)
    ulid       = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    product    = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="prices")
    type       = models.CharField(max_length=20, choices=PRICE_TYPE_CHOICES)
    interval   = models.CharField(max_length=10, choices=PRICE_INTERVAL_CHOICES, blank=True)
    currency   = models.CharField(max_length=3, choices=CURRENCY_CHOICES)
    amount     = models.IntegerField()
    is_active  = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.product_id}:{self.currency}:{self.amount}"

    class Meta:
        db_table = "price"
        verbose_name_plural = "09 Price"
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

    def __str__(self):
        return f"{self.price_id}:{self.provider}:{self.external_id}"

    class Meta:
        db_table = "price_external"
        verbose_name_plural = "09 PriceExternal"
        constraints = [
            models.UniqueConstraint(fields=["provider", "external_id"], name="uq_price_external_provider_external_id"),
            models.UniqueConstraint(fields=["price", "provider"], name="uq_price_external_price_id_provider"),
        ]


class PriceNotice(models.Model):
    """PriceNotice"""
    id           = models.BigAutoField(primary_key=True)
    subscription = models.ForeignKey(Subscription, on_delete=models.CASCADE, related_name="price_notices")
    price        = models.ForeignKey(Price, on_delete=models.PROTECT, related_name="notices")
    notified_at  = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.subscription_id}:{self.price_id}"

    class Meta:
        db_table = "price_notice"
        verbose_name_plural = "09 PriceNotice"
        constraints = [
            models.UniqueConstraint(fields=["subscription", "price"], name="uq_price_notice_subscription_id_price_id"),
        ]


class Purchase(models.Model):
    """Purchase"""
    id          = models.BigAutoField(primary_key=True)
    user        = models.ForeignKey(User, on_delete=models.PROTECT, related_name="purchases")
    product     = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="purchases")
    price       = models.ForeignKey(Price, on_delete=models.PROTECT, related_name="purchases")
    transaction = models.ForeignKey(PaymentTransaction, on_delete=models.PROTECT, related_name="purchases")
    expires_at  = models.DateTimeField(blank=True, null=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user_id}:{self.product_id}"

    class Meta:
        db_table = "purchase"
        verbose_name_plural = "09 Purchase"
        constraints = [
            models.UniqueConstraint(fields=["transaction"], name="uq_purchase_transaction_id"),
        ]
