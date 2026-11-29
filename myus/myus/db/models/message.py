from django_ulid.models import ulid
from django.contrib import admin
from django.db import models
from myus.utils.constants.choice import REACTION_EMOJI_CHOICES
from .media import Chat
from .user import User


class MessageManager(models.Manager):
    def get_queryset(self):
        return super().get_queryset().select_related("author", "parent", "chat")


class Message(models.Model):
    """Message"""
    id         = models.BigAutoField(primary_key=True)
    ulid       = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    author     = models.ForeignKey(User, on_delete=models.CASCADE)
    chat       = models.ForeignKey(Chat, on_delete=models.CASCADE, related_name="message")
    parent     = models.ForeignKey("self", on_delete=models.CASCADE, related_name="reply", null=True)
    text       = models.TextField()
    is_ai      = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = MessageManager()

    def __str__(self):
        return str(self.id)

    @admin.display(description="reply")
    def reply_count(self):
       return self.reply.filter(parent=self).count()

    class Meta:
        db_table = "message"
        verbose_name_plural = "14 メッセージ"
        indexes = [models.Index(fields=["parent"], name="ix_message_parent")]


class MessageReaction(models.Model):
    """MessageReaction"""
    id         = models.BigAutoField(primary_key=True)
    message    = models.ForeignKey(Message, on_delete=models.CASCADE, related_name="reaction")
    user       = models.ForeignKey(User, on_delete=models.CASCADE)
    emoji      = models.CharField(max_length=10, choices=REACTION_EMOJI_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return str(self.emoji)

    class Meta:
        db_table = "message_reaction"
        verbose_name_plural = "14 メッセージのリアクション"
        constraints = [models.UniqueConstraint(fields=["message", "user", "emoji"], name="uq_message_reaction_message_id_user_id_emoji")]


class MessagePoll(models.Model):
    """MessagePoll"""
    id         = models.BigAutoField(primary_key=True)
    message    = models.OneToOneField(Message, on_delete=models.CASCADE, related_name="poll")
    vote_limit = models.PositiveSmallIntegerField()
    is_closed  = models.BooleanField(default=False)
    ends_at    = models.DateTimeField(null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return str(self.id)

    class Meta:
        db_table = "message_poll"
        verbose_name_plural = "14 メッセージの投票"


class MessagePollOption(models.Model):
    """MessagePollOption"""
    id       = models.BigAutoField(primary_key=True)
    ulid     = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    poll     = models.ForeignKey(MessagePoll, on_delete=models.CASCADE, related_name="option")
    text     = models.CharField(max_length=100)
    sequence = models.PositiveSmallIntegerField()

    def __str__(self):
        return str(self.text)

    class Meta:
        db_table = "message_poll_option"
        verbose_name_plural = "14 メッセージの投票の選択肢"
        constraints = [models.UniqueConstraint(fields=["poll", "sequence"], name="uq_message_poll_option_poll_id_sequence")]


class MessagePollVote(models.Model):
    """MessagePollVote"""
    id         = models.BigAutoField(primary_key=True)
    option     = models.ForeignKey(MessagePollOption, on_delete=models.CASCADE, related_name="vote")
    user       = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return str(self.id)

    class Meta:
        db_table = "message_poll_vote"
        verbose_name_plural = "14 メッセージの投票の票"
        constraints = [models.UniqueConstraint(fields=["option", "user"], name="uq_message_poll_vote_option_id_user_id")]
