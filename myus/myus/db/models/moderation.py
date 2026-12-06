from django.db import models


class NgWord(models.Model):
    """NgWord"""
    id   = models.BigAutoField(primary_key=True)
    word = models.CharField(max_length=30, unique=True)

    def __str__(self) -> str:
        return self.word

    class Meta:
        db_table = "ng_word"
        verbose_name_plural = "07 NgWord"
