from typing import Any
from myus.utils.functions.common import new_ulid
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager
from django.core.validators import RegexValidator, MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone
from myus.utils.constants.choice import AI_PROVIDER_CHOICES, COUNTRY_CHOICES, GENDER_CHOICES, PLAN_CHOICES, BAR_COLOR_CHOICES, AUDIO_BAR_COLOR_CHOICES, PLAYER_COLOR_CHOICES, NOTIFICATION_SOUND_CHOICES
from myus.utils.enum.notification import NotificationSound
from myus.utils.enum.user import PlanName
from myus.utils.functions.file import avatar_upload


class UserManager(BaseUserManager["User"]):
    def create_user(self, email: str, username: str, nickname: str, password: str | None = None) -> "User":
        if not email:
            raise ValueError("Users must have an email")
        elif not username:
            raise ValueError("Users must have an username")
        elif not nickname:
            raise ValueError("Users must have an nickname")
        user: User = self.model(email=self.normalize_email(email), username=username, nickname=nickname)
        user.set_password(password)
        user.is_active=False
        user.save(using=self._db)
        return user

    def create_superuser(self, email: str, username: str, nickname: str, password: str) -> User:
        user = self.create_user(email, username, nickname, password)
        user.is_staff = True
        user.save(using=self._db)
        return user

class User(AbstractBaseUser):
    """User"""
    img       = "../static/img/user_icon.png"
    id        = models.BigAutoField(primary_key=True)
    ulid      = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    avatar    = models.ImageField(upload_to=avatar_upload, max_length=255, default=img, blank=True)
    password  = models.CharField(max_length=255)
    email     = models.EmailField(max_length=255, unique=True)
    username  = models.CharField(max_length=20, unique=True)
    nickname  = models.CharField(max_length=80, unique=True)
    is_active = models.BooleanField(default=True)
    is_staff  = models.BooleanField(default=False)
    joined_at = models.DateTimeField(default=timezone.now)
    banned_at = models.DateTimeField(blank=True, null=True)

    last_login = None

    objects = UserManager()

    EMAIL_FIELD = "email"
    USERNAME_FIELD = "username"
    REQUIRED_FIELDS = ["email"]

    def __str__(self) -> str:
        return self.nickname

    def has_perm(self, perm: str, obj: Any = None) -> bool:
        return True

    def has_module_perms(self, app_label: str) -> bool:
        return True

    class Meta(AbstractBaseUser.Meta):
        db_table = "user"
        verbose_name_plural = "01 User"


class UserProfile(models.Model):
    """UserProfile"""
    id          = models.BigAutoField(primary_key=True)
    message     = "電話番号は090-1234-5678の形式で入力する必要があります。最大15桁まで入力できます"
    phone_no    = RegexValidator(regex=r"\d{2,4}-?\d{2,4}-?\d{3,4}", message=message)
    user        = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    last_name   = models.CharField(max_length=50)
    first_name  = models.CharField(max_length=50)
    born_on     = models.DateField()
    gender      = models.CharField(choices=GENDER_CHOICES, max_length=6)
    phone       = models.CharField(validators=[phone_no], max_length=15, blank=True)
    country     = models.CharField(max_length=255, choices=COUNTRY_CHOICES)
    postal_code = models.CharField(max_length=255, blank=True)
    prefecture  = models.CharField(max_length=255, blank=True)
    city        = models.CharField(max_length=255, blank=True)
    street      = models.CharField(max_length=255, blank=True)

    class Meta:
        db_table = "user_profile"
        verbose_name_plural = "01 UserProfile"


class UserMypage(models.Model):
    """UserMypage"""
    img            = "../static/img/MyUs_banner.png"
    id             = models.BigAutoField(primary_key=True)
    user           = models.OneToOneField(User, on_delete=models.CASCADE, related_name="mypage")
    banner         = models.ImageField(upload_to=avatar_upload, max_length=255, default=img, blank=True)
    email          = models.EmailField(max_length=255, blank=True)
    bio            = models.TextField()
    follower_count = models.IntegerField(verbose_name="follower", default=0)
    followee_count = models.IntegerField(verbose_name="followee", default=0)

    class Meta:
        db_table = "user_mypage"
        verbose_name_plural = "01 UserMypage"


class UserCustom(models.Model):
    """UserCustom"""
    id                  = models.BigAutoField(primary_key=True)
    user                = models.OneToOneField(User, on_delete=models.CASCADE, related_name="custom")
    bar_color           = models.CharField(max_length=20, choices=BAR_COLOR_CHOICES)
    audio_bar_color     = models.CharField(max_length=20, choices=AUDIO_BAR_COLOR_CHOICES)
    player_color        = models.CharField(max_length=20, choices=PLAYER_COLOR_CHOICES)
    ai_provider         = models.CharField(max_length=20, choices=AI_PROVIDER_CHOICES, blank=True, default="")
    is_ad_shown         = models.BooleanField(default=True)
    is_search_tag_shown = models.BooleanField(default=True)
    is_history_saved    = models.BooleanField(default=True)

    class Meta:
        db_table = "user_custom"
        verbose_name_plural = "01 UserCustom"


class UserAi(models.Model):
    """UserAi"""
    id            = models.BigAutoField(primary_key=True)
    user          = models.ForeignKey(User, on_delete=models.CASCADE, related_name="ais")
    provider      = models.CharField(max_length=20, choices=AI_PROVIDER_CHOICES)
    encrypted_key = models.TextField()
    key_suffix    = models.CharField(max_length=4)

    class Meta:
        db_table = "user_ai"
        verbose_name_plural = "01 UserAi"
        constraints = [
            models.UniqueConstraint(fields=["user", "provider"], name="uq_user_ai_user_id_provider"),
        ]


class UserNotification(models.Model):
    """UserNotification"""
    id          = models.BigAutoField(primary_key=True)
    user        = models.OneToOneField(User, on_delete=models.CASCADE, related_name="notification")
    sound       = models.CharField(max_length=20, choices=NOTIFICATION_SOUND_CHOICES, default=NotificationSound.OFF)
    is_video    = models.BooleanField(default=False)
    is_audio    = models.BooleanField(default=False)
    is_blog     = models.BooleanField(default=False)
    is_comic    = models.BooleanField(default=False)
    is_picture  = models.BooleanField(default=False)
    is_chat     = models.BooleanField(default=False)
    is_follow   = models.BooleanField(default=True)
    is_reply    = models.BooleanField(default=True)
    is_mention  = models.BooleanField(default=True)
    is_like     = models.BooleanField(default=True)
    is_views    = models.BooleanField(default=True)
    is_relation = models.BooleanField(default=True)

    class Meta:
        db_table = "user_notification"
        verbose_name_plural = "01 UserNotification"


class UserPlan(models.Model):
    """UserPlan"""
    id         = models.BigAutoField(primary_key=True)
    user       = models.OneToOneField(User, on_delete=models.CASCADE, related_name="user_plan")
    plan       = models.CharField(max_length=30, choices=PLAN_CHOICES, default=PlanName.FREE)
    is_paid    = models.BooleanField(default=False)
    started_at = models.DateTimeField(blank=True, null=True)
    ends_at    = models.DateTimeField(blank=True, null=True)

    def __str__(self) -> str:
        return self.plan

    class Meta:
        db_table = "user_plan"
        verbose_name_plural = "01 UserPlan"


class SearchTag(models.Model):
    """SearchTag"""
    id       = models.BigAutoField(primary_key=True)
    author   = models.ForeignKey(User, on_delete=models.CASCADE)
    name     = models.CharField(max_length=30)
    sequence = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(20)])

    def __str__(self) -> str:
        return self.name

    class Meta:
        db_table = "search_tag"
        verbose_name_plural = "01 SearchTag"
        indexes = [models.Index(fields=["author", "sequence"], name="ix_search_tag_author_sequence")]


class Follow(models.Model):
    """Follow"""
    id         = models.BigAutoField(primary_key=True)
    follower   = models.ForeignKey(User, on_delete=models.CASCADE, related_name="follower")
    followee   = models.ForeignKey(User, on_delete=models.CASCADE, related_name="followee")
    is_active  = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.follower} : {self.followee}"

    class Meta:
        db_table = "follow"
        verbose_name_plural = "01 Follow"
        indexes = [
            models.Index(fields=["follower"], name="ix_follow_follower"),
            models.Index(fields=["followee"], name="ix_follow_followee"),
        ]
        constraints = [
            models.UniqueConstraint(fields=["follower", "followee"], name="uq_follow_follower_id_followee_id"),
        ]
