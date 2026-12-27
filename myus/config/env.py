import os
from dataclasses import dataclass
from pathlib import Path
from typing import TypeVar
from config.dataclass_env import new


T = TypeVar("T")

BASE_DIR = Path(__file__).resolve().parent.parent
ENV_PATH = Path("envs/django.env")


@dataclass(frozen=True)
class Environment:
    # Django
    secret_key: str
    debug: bool
    allowed_hosts: list[str]
    cors_allowed_origins: list[str]
    csrf_trusted_origins: list[str]
    domain_url: str
    frontend_url: str

    # MySQL
    mysql_engine: str
    mysql_database: str
    mysql_host: str
    mysql_port: int
    mysql_user: str
    mysql_password: str

    # Redis
    redis_host: str
    redis_port: int
    redis_password: str

    # Email
    email_host: str
    email_port: int
    email_host_user: str
    email_host_password: str
    email_from: str

    # Stripe
    stripe_secret_key: str
    stripe_public_key: str
    stripe_webhook_secret: str

    # Media 本番だけ使う
    aws_storage_bucket_name: str = ""
    aws_s3_region_name: str = "ap-northeast-1"
    media_domain: str = ""
    hires_bucket_name: str = ""
    picture_bucket_name: str = ""
    comic_bucket_name: str = ""

    # encoder を起動する ECS 本番だけ使う
    ecs_cluster: str = ""
    ecs_encoder_task: str = ""
    ecs_subnets: str = ""
    ecs_security_group: str = ""

    # ライブ配信
    live_enabled: bool = False
    live_channel_prefix: str = "myus-live-local"
    ivs_recording_configuration_arn: str = ""
    ivs_recording_bucket_name: str = ""
    ivs_playback_private_key: str = ""

    # Media
    media_token_secret: str = ""

    # Sentry 本番だけ使う
    sentry_dsn: str = ""


def load_env(env_path: Path) -> None:
    """envファイルから環境変数を読み込む"""
    if os.path.exists(env_path):
        with open(env_path) as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    key, _, value = line.partition("=")
                    os.environ.setdefault(key.strip(), value.strip())


load_env(BASE_DIR / ENV_PATH)
env = new(Environment)
