from datetime import datetime, timedelta


BAN_VISIBLE_DAYS = 31


def ban_hidden_since(now: datetime) -> datetime:
    return now - timedelta(days=BAN_VISIBLE_DAYS)


def is_ban_hidden(banned_at: datetime | None, now: datetime) -> bool:
    return banned_at is not None and banned_at <= ban_hidden_since(now)
