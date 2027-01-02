import json
import sys
from datetime import timedelta
from typing import Any
from django.utils import timezone
from myus.db.models.channel import Channel
from myus.db.models.media import Audio, Blog, Chat, Comic, Picture, Video
from myus.db.models.user import User
from myus.utils.functions.common import new_ulid


MODELS: dict[str, Any] = {"video": Video, "audio": Audio, "blog": Blog, "comic": Comic, "picture": Picture, "chat": Chat}


def copy_works(username: str) -> None:
    channel = Channel.objects.get(owner__username=username, is_default=True)
    ulids: dict[str, str] = {}
    for kind, model in MODELS.items():
        obj = model.objects.filter(is_published=True, published_at__lte=timezone.now()).order_by("id")[0]
        obj.pk, obj.ulid, obj.channel, obj.is_limited = None, new_ulid(), channel, False
        obj.title = f"e2e {username} {kind}"
        if kind == "chat":
            obj.ends_on = obj.sale_ends_on = None

        obj.save(force_insert=True)
        ulids[kind] = obj.ulid

    sys.stdout.write(json.dumps(ulids))


def set_published(username: str, is_published: bool) -> None:
    for model in MODELS.values():
        model.objects.filter(channel__owner__username=username).update(is_published=is_published)


def delete_works(username: str) -> None:
    for model in MODELS.values():
        model.objects.filter(channel__owner__username=username).delete()


def default_channel(username: str) -> None:
    sys.stdout.write(str(Channel.objects.get(owner__username=username, is_default=True).ulid))


def set_richtext(ulid: str, richtext: str) -> None:
    Blog.objects.filter(ulid=ulid).update(richtext=richtext)


def saved_images(username: str) -> None:
    user = User.objects.get(username=username)
    counts = {kind: MODELS[kind].objects.filter(channel__owner=user).count() for kind in ("blog", "comic", "picture")}
    sys.stdout.write(json.dumps({"avatar": str(user.avatar), "banner": str(user.mypage.banner), "channels": Channel.objects.filter(owner=user).count(), **counts}))


def category(kind: str) -> None:
    sys.stdout.write(MODELS[kind].objects.filter(category__isnull=False)[0].category.ulid)


def ban(username: str, days: int) -> None:
    user = User.objects.get(username=username)
    user.banned_at, user.is_active = timezone.now() - timedelta(days=days), False
    user.save()
