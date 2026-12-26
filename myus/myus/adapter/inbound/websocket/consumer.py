import json
from asgiref.sync import async_to_sync
from channels.generic.websocket import WebsocketConsumer
from django.urls import path
from myus.usecase.auth.core import verify_token
from myus.usecase.live.core import is_joinable_live
from myus.usecase.media.main.chat.core import is_joinable_chat
from myus.utils.common.logger import log


class BroadcastConsumer(WebsocketConsumer):
    room_group_name = ""

    def join_group(self, group_name: str) -> None:
        self.room_group_name = group_name
        async_to_sync(self.channel_layer.group_add)(group_name, self.channel_name)
        self.accept()

    def disconnect(self, code: int) -> None:
        if len(self.room_group_name) == 0:
            return
        async_to_sync(self.channel_layer.group_discard)(self.room_group_name, self.channel_name)

    def broadcast_message(self, event: dict[str, object]) -> None:
        self.send(text_data=json.dumps(event["message"]))


class NotificationConsumer(BroadcastConsumer):
    def connect(self) -> None:
        token = self.scope["cookies"].get("access_token", "")
        user_id_ret = verify_token(token, "access")
        if user_id_ret.is_err:
            self.close()
            return

        user_id = user_id_ret.ok_value
        self.join_group(f"notification_{user_id}")


class ChatConsumer(BroadcastConsumer):
    def connect(self) -> None:
        ulid = self.scope["url_route"]["kwargs"]["ulid"]
        token = self.scope["cookies"].get("access_token", "")
        user_id_ret = verify_token(token, "access")
        if user_id_ret.is_err:
            self.close()
            return

        user_id = user_id_ret.ok_value
        joinable_ret = is_joinable_chat(user_id, ulid)
        if joinable_ret.is_err:
            self.close()
            return

        is_joinable = joinable_ret.ok_value
        if not is_joinable:
            log.warning("not joinable", ulid=ulid, user_id=user_id)
            self.close()
            return

        self.join_group(f"chat_detail_{ulid}")


class LiveConsumer(BroadcastConsumer):
    def connect(self) -> None:
        ulid = self.scope["url_route"]["kwargs"]["ulid"]
        token = self.scope["cookies"].get("access_token", "")
        user_id_ret = verify_token(token, "access")
        user_id = None if user_id_ret.is_err else user_id_ret.ok_value
        joinable_ret = is_joinable_live(user_id, ulid)
        if joinable_ret.is_err:
            self.close()
            return

        is_joinable = joinable_ret.ok_value
        if not is_joinable:
            log.warning("not joinable", ulid=ulid, user_id=user_id)
            self.close()
            return

        self.join_group(f"live_{ulid}")


websocket_urlpatterns = [
    path("ws/notification", NotificationConsumer.as_asgi()),
    path("ws/chat/detail/<ulid>", ChatConsumer.as_asgi()),
    path("ws/live/<ulid>", LiveConsumer.as_asgi()),
]
