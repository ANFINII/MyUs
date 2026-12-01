import json
from asgiref.sync import async_to_sync
from channels.generic.websocket import WebsocketConsumer
from django.urls import path
from myus.usecase.auth.core import verify_token
from myus.usecase.media.main.chat.core import is_joinable_chat
from myus.utils.common.logger import log


class ChatConsumer(WebsocketConsumer):
    def connect(self) -> None:
        ulid = self.scope["url_route"]["kwargs"]["ulid"]
        self.room_group_name = f"chat_detail_{ulid}"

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

        async_to_sync(self.channel_layer.group_add)(self.room_group_name, self.channel_name)
        self.accept()

    def disconnect(self, code: int) -> None:
        async_to_sync(self.channel_layer.group_discard)(self.room_group_name, self.channel_name)

    def chat_message(self, event: dict[str, object]) -> None:
        self.send(text_data=json.dumps(event["message"]))


websocket_urlpatterns = [
    path("ws/chat/detail/<ulid>", ChatConsumer.as_asgi()),
]
