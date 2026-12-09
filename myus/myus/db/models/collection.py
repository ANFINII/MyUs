from myus.utils.functions.common import new_ulid
from django.db import models
from myus.utils.constants.choice import MEDIA_TYPE_CHOICES
from .channel import Channel
from .media import Audio, Video
from .user import User


class Series(models.Model):
    """Series"""
    id         = models.BigAutoField(primary_key=True)
    ulid       = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    channel    = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="series")
    media_type = models.CharField(max_length=7, choices=MEDIA_TYPE_CHOICES)
    title      = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return self.title

    class Meta:
        db_table = "series"
        verbose_name_plural = "05 Series"
        indexes = [models.Index(fields=["channel", "media_type"], name="ix_series_channel_media_type")]


class SeriesMedia(models.Model):
    """SeriesMedia"""
    id         = models.BigAutoField(primary_key=True)
    series     = models.ForeignKey(Series, on_delete=models.CASCADE, related_name="series_media")
    media_type = models.CharField(max_length=7, choices=MEDIA_TYPE_CHOICES)
    object_id  = models.PositiveBigIntegerField()
    sequence   = models.IntegerField()

    class Meta:
        db_table = "series_media"
        verbose_name_plural = "05 SeriesMedia"
        constraints = [models.UniqueConstraint(fields=["media_type", "object_id"], name="uq_series_media_type_object_id")]
        indexes = [models.Index(fields=["series", "sequence"], name="ix_series_media_sequence")]


class Playlist(models.Model):
    """Playlist"""
    id           = models.BigAutoField(primary_key=True)
    ulid         = models.CharField(max_length=26, unique=True, editable=False, default=new_ulid)
    author       = models.ForeignKey(User, on_delete=models.CASCADE, related_name="playlists")
    title        = models.CharField(max_length=100)
    description  = models.TextField(blank=True, default="")
    thumbnail    = models.ImageField(max_length=255, blank=True)
    is_published = models.BooleanField()
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return self.title

    class Meta:
        db_table = "playlist"
        verbose_name_plural = "05 Playlist"
        indexes = [models.Index(fields=["author", "-updated_at"], name="ix_playlist_author_updated")]


class PlaylistAudio(models.Model):
    """PlaylistAudio"""
    id       = models.BigAutoField(primary_key=True)
    playlist = models.ForeignKey(Playlist, on_delete=models.CASCADE, related_name="playlist_audios")
    audio    = models.ForeignKey(Audio, on_delete=models.CASCADE)
    sequence = models.IntegerField()

    class Meta:
        db_table = "playlist_audio"
        verbose_name_plural = "05 PlaylistAudio"
        constraints = [models.UniqueConstraint(fields=["playlist", "audio"], name="uq_playlist_audio_playlist_id_audio_id")]
        indexes = [models.Index(fields=["playlist", "sequence"], name="ix_playlist_audio_sequence")]


class WatchLater(models.Model):
    """WatchLater"""
    id         = models.BigAutoField(primary_key=True)
    user       = models.ForeignKey(User, on_delete=models.CASCADE)
    video      = models.ForeignKey(Video, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.user} : {self.video}"

    class Meta:
        db_table = "watch_later"
        verbose_name_plural = "05 WatchLater"
        indexes = [models.Index(fields=["user", "-created_at"], name="ix_watch_later_user_created")]
        constraints = [models.UniqueConstraint(fields=["user", "video"], name="uq_watch_later_user_id_video_id")]


class WatchHistory(models.Model):
    """WatchHistory"""
    id         = models.BigAutoField(primary_key=True)
    user       = models.ForeignKey(User, on_delete=models.CASCADE)
    media_type = models.CharField(max_length=7, choices=MEDIA_TYPE_CHOICES)
    object_id  = models.PositiveBigIntegerField()
    seconds    = models.PositiveIntegerField()
    watched_at = models.DateTimeField()

    def __str__(self) -> str:
        return f"{self.user} : {self.media_type} {self.object_id}"

    class Meta:
        db_table = "watch_history"
        verbose_name_plural = "05 WatchHistory"
        indexes = [models.Index(fields=["user", "-watched_at"], name="ix_watch_history_user_watched")]
        constraints = [models.UniqueConstraint(fields=["user", "media_type", "object_id"], name="uq_watch_history_user_id_media_type_object_id")]
