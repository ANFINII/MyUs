import myus.utils.enum.notification
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('myus', '0007_ad_share'),
    ]

    operations = [
        migrations.AddField(
            model_name='usernotification',
            name='sound_mode',
            field=models.CharField(choices=[(myus.utils.enum.notification.SoundMode['OFF'], myus.utils.enum.notification.SoundMode['OFF']), (myus.utils.enum.notification.SoundMode['MENTION'], myus.utils.enum.notification.SoundMode['MENTION']), (myus.utils.enum.notification.SoundMode['NOTIFICATION'], myus.utils.enum.notification.SoundMode['NOTIFICATION']), (myus.utils.enum.notification.SoundMode['ALL'], myus.utils.enum.notification.SoundMode['ALL'])], default='Off', max_length=20),
        ),
    ]
