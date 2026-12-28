from django.db import migrations, models


def all_ages() -> list[str]:
    return ["Under18", "Age18", "Age25", "Age35", "Age45", "Over55"]


class Migration(migrations.Migration):

    dependencies = [
        ("myus", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="advertise",
            name="gender",
            field=models.CharField(choices=[("All", "すべて"), ("Male", "男性"), ("Female", "女性")], default="All", max_length=10),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="advertise",
            name="ages",
            field=models.JSONField(default=all_ages),
            preserve_default=False,
        ),
    ]
