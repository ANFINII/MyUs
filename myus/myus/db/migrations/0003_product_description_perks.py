from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('myus', '0002_user_ai'),
    ]

    operations = [
        migrations.AddField(
            model_name='product',
            name='description',
            field=models.CharField(blank=True, default='', max_length=200),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name='product',
            name='perks',
            field=models.JSONField(default=list),
            preserve_default=False,
        ),
    ]
