from myus.db.models.es import EsLedgerEntryIndex
from myus.domain.es.ledger_index.data import LedgerEntryIndexData


def convert_data(obj: EsLedgerEntryIndex) -> LedgerEntryIndexData:
    return LedgerEntryIndexData(
        id=obj.id,
        ledger_id=obj.ledger_id,
        idempotency_key=obj.idempotency_key,
    )


def marshal_data(data: LedgerEntryIndexData) -> EsLedgerEntryIndex:
    return EsLedgerEntryIndex(
        id=data.id if data.id != 0 else None,
        ledger_id=data.ledger_id,
        idempotency_key=data.idempotency_key,
    )
