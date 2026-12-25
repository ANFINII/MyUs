import myus.utils.enum.media
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('myus', '0008_sound_mode'),
    ]

    operations = [
        migrations.AddField(
            model_name='video',
            name='type',
            field=models.CharField(choices=[(myus.utils.enum.media.VideoType['NORMAL'], myus.utils.enum.media.VideoType['NORMAL']), (myus.utils.enum.media.VideoType['SHORT'], myus.utils.enum.media.VideoType['SHORT'])], default='Normal', max_length=6),
            preserve_default=False,
        ),
    ]
