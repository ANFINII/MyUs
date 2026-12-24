from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('myus', '0005_advertise_log'),
    ]

    operations = [
        migrations.AddField(
            model_name='advertise',
            name='play_amount',
            field=models.IntegerField(default=0),
        ),
        migrations.AddField(
            model_name='advertise',
            name='click_amount',
            field=models.IntegerField(default=0),
        ),
        migrations.AddField(
            model_name='advertiselog',
            name='amount',
            field=models.IntegerField(default=0),
            preserve_default=False,
        ),
        migrations.AddIndex(
            model_name='advertiselog',
            index=models.Index(fields=['ip_address', 'created_at'], name='ix_advertise_log_ip_address'),
        ),
        migrations.RunSQL(
            sql="UPDATE advertise SET play_amount = price WHERE type = 'All' AND format = 'Video' AND ends_on < CURDATE()",
            reverse_sql=migrations.RunSQL.noop,
        ),
    ]
