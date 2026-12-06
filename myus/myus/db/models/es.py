from django.db import models
from myus.utils.constants.choice import PROJECTOR_CHOICES


class EsEvent(models.Model):
    """EsEvent"""
    id             = models.BigAutoField(primary_key=True)
    event_type     = models.CharField(max_length=100)
    event_id       = models.UUIDField(unique=True)
    aggregate_type = models.CharField(max_length=50)
    aggregate_id   = models.CharField(max_length=255)
    payload        = models.TextField()
    seq            = models.PositiveIntegerField()
    occurred_at    = models.DateTimeField()
    created_at     = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.aggregate_type}:{self.aggregate_id}:{self.seq}:{self.event_type}"

    class Meta:
        db_table = "es_event"
        verbose_name_plural = "14 EsEvent"
        constraints = [
            models.UniqueConstraint(fields=["aggregate_type", "aggregate_id", "seq"], name="uq_es_event_aggregate_seq"),
        ]


class EsOutbox(models.Model):
    """EsOutbox"""
    id             = models.BigAutoField(primary_key=True)
    aggregate_type = models.CharField(max_length=50)
    aggregate_id   = models.CharField(max_length=255)
    seq            = models.PositiveIntegerField()
    created_at     = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.aggregate_type}:{self.aggregate_id}:{self.seq}"

    class Meta:
        db_table = "es_outbox"
        verbose_name_plural = "14 EsOutbox"
        constraints = [
            models.UniqueConstraint(fields=["aggregate_type", "aggregate_id", "seq"], name="uq_es_outbox_aggregate_seq"),
        ]


class EsProjectionProgress(models.Model):
    """EsProjectionProgress"""
    id               = models.BigAutoField(primary_key=True)
    aggregate_type   = models.CharField(max_length=50)
    aggregate_id     = models.CharField(max_length=255)
    projector        = models.CharField(max_length=50, choices=PROJECTOR_CHOICES)
    last_applied_seq = models.PositiveIntegerField()

    def __str__(self) -> str:
        return f"{self.projector}:{self.aggregate_type}:{self.aggregate_id}:{self.last_applied_seq}"

    class Meta:
        db_table = "es_projection_progress"
        verbose_name_plural = "14 EsProjectionProgress"
        constraints = [
            models.UniqueConstraint(fields=["projector", "aggregate_type", "aggregate_id"], name="uq_es_projection_progress_projector_aggregate"),
        ]


class EsLedgerEntryIndex(models.Model):
    """EsLedgerEntryIndex"""
    id              = models.BigAutoField(primary_key=True)
    ledger_id       = models.CharField(max_length=255)
    idempotency_key = models.CharField(max_length=255)
    created_at      = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.ledger_id}:{self.idempotency_key}"

    class Meta:
        db_table = "es_ledger_entry_index"
        verbose_name_plural = "14 EsLedgerEntryIndex"
        constraints = [
            models.UniqueConstraint(fields=["ledger_id", "idempotency_key"], name="uq_es_ledger_entry_index_ledger_id_idempotency_key"),
        ]
