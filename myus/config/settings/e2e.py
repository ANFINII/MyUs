import os
from config.env import BASE_DIR
from config.settings.local import *
from tests.e2e.ai import install


E2E_DIR = os.path.join(BASE_DIR, "e2e_files")
MEDIA_ROOT = os.path.join(E2E_DIR, "media")
PRIVATE_ROOT = os.path.join(E2E_DIR, "private")
MAIL_DIR = os.path.join(E2E_DIR, "mail")

SIGNED_STORAGE = {"BACKEND": "config.storages.SignedFileSystemStorage", "OPTIONS": {"location": PRIVATE_ROOT}}
STORAGES = {**STORAGES, "private": SIGNED_STORAGE, "picture": SIGNED_STORAGE, "comic": SIGNED_STORAGE}
MAILERS["default"] = {"BACKEND": "django.core.mail.backends.filebased.EmailBackend", "OPTIONS": {"file_path": MAIL_DIR}}

CHANNEL_LAYERS = {"default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}}
LIVE_ENABLED = False
STRIPE_SECRET_KEY = "sk_test_e2e"
STRIPE_WEBHOOK_SECRET = "whsec_e2e"
ECS_CLUSTER = ""
NINJA_NUM_PROXIES = 1
CORS_ALLOW_HEADERS = (*CORS_ALLOW_HEADERS, "x-forwarded-for")
PRIVATE_URL_EXPIRE = 20
install()
