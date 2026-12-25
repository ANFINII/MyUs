import myus.utils.enum.notification
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('myus', '0007_ad_share'),
    ]

    operations = [
        migrations.AddField(
            model_name='usernotification',
            name='sound',
            field=models.CharField(choices=[(myus.utils.enum.notification.NotificationSound['OFF'], myus.utils.enum.notification.NotificationSound['OFF']), (myus.utils.enum.notification.NotificationSound['MENTION'], myus.utils.enum.notification.NotificationSound['MENTION']), (myus.utils.enum.notification.NotificationSound['NOTIFICATION'], myus.utils.enum.notification.NotificationSound['NOTIFICATION']), (myus.utils.enum.notification.NotificationSound['ALL'], myus.utils.enum.notification.NotificationSound['ALL'])], default='Off', max_length=20),
        ),
    ]
