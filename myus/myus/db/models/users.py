from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from .user import User


class SearchTag(models.Model):
    """SearchTag"""
    id       = models.BigAutoField(primary_key=True)
    author   = models.ForeignKey(User, on_delete=models.CASCADE)
    sequence = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(20)])
    name     = models.CharField(max_length=30)

    def __str__(self):
        return self.name

    class Meta:
        db_table = "search_tag"
        verbose_name_plural = "08 検索タグ"
        indexes = [models.Index(fields=["author", "sequence"], name="ix_search_tag_author_sequence")]


class Follow(models.Model):
    """Follow"""
    id         = models.BigAutoField(primary_key=True)
    follower   = models.ForeignKey(User, on_delete=models.CASCADE, related_name="follower")
    following  = models.ForeignKey(User, on_delete=models.CASCADE, related_name="following")
    is_follow  = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.follower} : {self.following}"

    class Meta:
        db_table = "follow"
        verbose_name_plural = "10 フォロー"
        indexes = [
            models.Index(fields=["follower"], name="ix_follow_follower"),
            models.Index(fields=["following"], name="ix_follow_following"),
        ]
        constraints = [
            models.UniqueConstraint(fields=["follower", "following"], name="uq_follow_follower_id_following_id"),
        ]
