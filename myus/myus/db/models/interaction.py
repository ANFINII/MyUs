from django.contrib import admin
from django.db import models
from myus.utils.constants.choice import LIKE_OBJECT_TYPE_CHOICES, REACTION_EMOJI_CHOICES
from myus.utils.enum.like import LikeObjectType
from myus.utils.functions.common import new_ulid
from .channel import Channel
from .user import User


class Like(models.Model):
    """Like"""
    id          = models.BigAutoField(primary_key=True)
    user        = models.ForeignKey(User, on_delete=models.CASCADE, related_name="likes")
    object_type = models.CharField(max_length=7, choices=LIKE_OBJECT_TYPE_CHOICES)
    object_id   = models.PositiveBigIntegerField()
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "like"
        verbose_name_plural = "06 Like"
        constraints = [models.UniqueConstraint(fields=["object_type", "object_id", "user"], name="uq_like_object_type_object_id_user_id")]
        indexes = [models.Index(fields=["user", "-created_at"], name="ix_like_user_created")]


class Comment(models.Model):
    """Comment"""
    id         = models.BigAutoField(primary_key=True)
    ulid       = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    author     = models.ForeignKey(User, on_delete=models.CASCADE)
    parent     = models.ForeignKey("self", on_delete=models.CASCADE, related_name="reply", blank=True, null=True)
    type_no    = models.IntegerField()
    type_name  = models.CharField(max_length=7)
    object_id  = models.PositiveBigIntegerField()
    text       = models.TextField()
    pinned_at  = models.DateTimeField(blank=True, null=True)
    deleted_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return str(self.id)

    @admin.display(description="like")
    def total_like(self) -> int:
        return Like.objects.filter(object_type=LikeObjectType.COMMENT, object_id=self.id).count()

    @admin.display(description="reply")
    def reply_count(self) -> int:
        return self.reply.filter(parent=self).count()

    class Meta:
        db_table = "comment"
        verbose_name_plural = "06 Comment"
        indexes = [
            models.Index(fields=["parent"], name="ix_comment_parent"),
            models.Index(fields=["type_no", "object_id"], name="ix_comment_type_object"),
        ]


class MessageManager(models.Manager):
    def get_queryset(self) -> models.QuerySet[Message]:
        return super().get_queryset().select_related("author", "parent", "chat")


class Message(models.Model):
    """Message"""
    id         = models.BigAutoField(primary_key=True)
    ulid       = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    author     = models.ForeignKey(User, on_delete=models.CASCADE)
    chat       = models.ForeignKey("Chat", on_delete=models.CASCADE, related_name="message")
    parent     = models.ForeignKey("self", on_delete=models.CASCADE, related_name="reply", blank=True, null=True)
    text       = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = MessageManager()

    def __str__(self) -> str:
        return str(self.id)

    @admin.display(description="reply")
    def reply_count(self) -> int:
       return self.reply.filter(parent=self).count()

    class Meta:
        db_table = "message"
        verbose_name_plural = "06 Message"
        indexes = [models.Index(fields=["parent"], name="ix_message_parent")]


class MessageReaction(models.Model):
    """MessageReaction"""
    id         = models.BigAutoField(primary_key=True)
    message    = models.ForeignKey(Message, on_delete=models.CASCADE, related_name="reaction")
    user       = models.ForeignKey(User, on_delete=models.CASCADE)
    emoji      = models.CharField(max_length=10, choices=REACTION_EMOJI_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return str(self.emoji)

    class Meta:
        db_table = "message_reaction"
        verbose_name_plural = "06 MessageReaction"
        constraints = [models.UniqueConstraint(fields=["message", "user", "emoji"], name="uq_message_reaction_message_id_user_id_emoji")]


class MessagePoll(models.Model):
    """MessagePoll"""
    id         = models.BigAutoField(primary_key=True)
    message    = models.OneToOneField(Message, on_delete=models.CASCADE, related_name="poll")
    vote_limit = models.PositiveSmallIntegerField()
    is_closed  = models.BooleanField(default=False)
    ends_at    = models.DateTimeField(null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return str(self.id)

    class Meta:
        db_table = "message_poll"
        verbose_name_plural = "06 MessagePoll"


class MessagePollOption(models.Model):
    """MessagePollOption"""
    id       = models.BigAutoField(primary_key=True)
    ulid     = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    poll     = models.ForeignKey(MessagePoll, on_delete=models.CASCADE, related_name="option")
    text     = models.CharField(max_length=100)
    sequence = models.PositiveSmallIntegerField()

    def __str__(self) -> str:
        return str(self.text)

    class Meta:
        db_table = "message_poll_option"
        verbose_name_plural = "06 MessagePollOption"
        constraints = [models.UniqueConstraint(fields=["poll", "sequence"], name="uq_message_poll_option_poll_id_sequence")]


class MessagePollVote(models.Model):
    """MessagePollVote"""
    id         = models.BigAutoField(primary_key=True)
    option     = models.ForeignKey(MessagePollOption, on_delete=models.CASCADE, related_name="vote")
    user       = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return str(self.id)

    class Meta:
        db_table = "message_poll_vote"
        verbose_name_plural = "06 MessagePollVote"
        constraints = [models.UniqueConstraint(fields=["option", "user"], name="uq_message_poll_vote_option_id_user_id")]


class Quip(models.Model):
    """Quip"""
    id         = models.BigAutoField(primary_key=True)
    ulid       = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    author     = models.ForeignKey(User, on_delete=models.CASCADE)
    channel    = models.ForeignKey(Channel, on_delete=models.CASCADE, blank=True, null=True)
    parent     = models.ForeignKey("self", on_delete=models.CASCADE, related_name="reply", blank=True, null=True)
    text       = models.TextField()
    edited_at  = models.DateTimeField(blank=True, null=True)
    pinned_at  = models.DateTimeField(blank=True, null=True)
    deleted_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return str(self.id)

    class Meta:
        db_table = "quip"
        verbose_name_plural = "06 Quip"
        indexes = [
            models.Index(fields=["parent"], name="ix_quip_parent"),
            models.Index(fields=["author", "-created_at"], name="ix_quip_author_created"),
            models.Index(fields=["channel", "-created_at"], name="ix_quip_channel_created"),
        ]


class QuipImage(models.Model):
    """QuipImage"""
    id       = models.BigAutoField(primary_key=True)
    quip     = models.ForeignKey(Quip, on_delete=models.CASCADE, related_name="images")
    image    = models.ImageField(max_length=255)
    format   = models.CharField(max_length=10)
    width    = models.IntegerField()
    height   = models.IntegerField()
    sequence = models.IntegerField()

    class Meta:
        db_table = "quip_image"
        verbose_name_plural = "06 QuipImage"
        constraints = [
            models.UniqueConstraint(fields=["quip", "sequence"], name="uq_quip_image_quip_id_sequence"),
        ]


class QuipNote(models.Model):
    """QuipNote"""
    id         = models.BigAutoField(primary_key=True)
    ulid       = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    quip       = models.ForeignKey(Quip, on_delete=models.CASCADE, related_name="notes")
    text       = models.TextField()
    sequence   = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "quip_note"
        verbose_name_plural = "06 QuipNote"
        constraints = [
            models.UniqueConstraint(fields=["quip", "sequence"], name="uq_quip_note_quip_id_sequence"),
        ]


class QuipHashtag(models.Model):
    """QuipHashtag"""
    id       = models.BigAutoField(primary_key=True)
    quip     = models.ForeignKey(Quip, on_delete=models.CASCADE, related_name="hashtags")
    name     = models.CharField(max_length=30)
    sequence = models.IntegerField()

    class Meta:
        db_table = "quip_hashtag"
        verbose_name_plural = "06 QuipHashtag"
        constraints = [
            models.UniqueConstraint(fields=["quip", "name"], name="uq_quip_hashtag_quip_id_name"),
        ]
        indexes = [models.Index(fields=["name"], name="ix_quip_hashtag_name")]


class QuipRepost(models.Model):
    """QuipRepost"""
    id         = models.BigAutoField(primary_key=True)
    user       = models.ForeignKey(User, on_delete=models.CASCADE, related_name="quip_reposts")
    quip       = models.ForeignKey(Quip, on_delete=models.CASCADE, related_name="reposts")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "quip_repost"
        verbose_name_plural = "06 QuipRepost"
        constraints = [models.UniqueConstraint(fields=["user", "quip"], name="uq_quip_repost_user_id_quip_id")]
        indexes = [
            models.Index(fields=["quip"], name="ix_quip_repost_quip"),
            models.Index(fields=["user", "-created_at"], name="ix_quip_repost_user_created"),
        ]


class QuipBookmark(models.Model):
    """QuipBookmark"""
    id         = models.BigAutoField(primary_key=True)
    user       = models.ForeignKey(User, on_delete=models.CASCADE, related_name="quip_bookmarks")
    quip       = models.ForeignKey(Quip, on_delete=models.CASCADE, related_name="bookmarks")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "quip_bookmark"
        verbose_name_plural = "06 QuipBookmark"
        constraints = [models.UniqueConstraint(fields=["user", "quip"], name="uq_quip_bookmark_user_id_quip_id")]
        indexes = [
            models.Index(fields=["quip"], name="ix_quip_bookmark_quip"),
            models.Index(fields=["user", "-created_at"], name="ix_quip_bookmark_user_created"),
        ]
