import base64
import hashlib
from cryptography.fernet import Fernet
from django.conf import settings


def secret_fernet() -> Fernet:
    key = hashlib.sha256(f"{settings.SECRET_KEY}:secret".encode()).digest()
    return Fernet(base64.urlsafe_b64encode(key))


def encrypt_secret(value: str) -> str:
    return secret_fernet().encrypt(value.encode()).decode()


def decrypt_secret(value: str) -> str:
    return secret_fernet().decrypt(value.encode()).decode()
