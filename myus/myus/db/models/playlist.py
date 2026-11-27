from django_ulid.models import ulid
from django.db import models
from .media import Audio
from .user import User


class Playlist(models.Model):
    """Playlist"""
    id           = models.BigAutoField(primary_key=True)
    ulid         = models.CharField(max_length=26, unique=True, editable=False, default=ulid.new)
    author       = models.ForeignKey(User, on_delete=models.CASCADE, related_name="playlists")
    title        = models.CharField(max_length=100)
    description  = models.TextField(blank=True, default="")
    image        = models.ImageField(max_length=255, blank=True)
    is_published = models.BooleanField()
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title

    class Meta:
        db_table = "playlist"
        verbose_name_plural = "02 Playlist"
        indexes = [models.Index(fields=["author", "-updated_at"], name="ix_playlist_author_updated")]


class PlaylistAudio(models.Model):
    """PlaylistAudio"""
    id       = models.BigAutoField(primary_key=True)
    playlist = models.ForeignKey(Playlist, on_delete=models.CASCADE, related_name="playlist_audios")
    audio    = models.ForeignKey(Audio, on_delete=models.CASCADE)
    sequence = models.IntegerField()

    class Meta:
        db_table = "playlist_audio"
        verbose_name_plural = "02 PlaylistAudio"
        constraints = [models.UniqueConstraint(fields=["playlist", "audio"], name="uq_playlist_audio_playlist_id_audio_id")]
        indexes = [models.Index(fields=["playlist", "sequence"], name="ix_playlist_audio_sequence")]
