from io import BytesIO
from typing import IO
from PIL import Image, ImageEnhance, ImageFilter, ImageOps
from django.core.files.base import ContentFile, File
from ..constants.image import ICC_MODES, WEBP_MAX_SIDE, BACKGROUND_BLUR, BACKGROUND_BRIGHTNESS




def open_image(file: File | IO[bytes]) -> tuple[Image.Image, bytes | None]:
    with Image.open(file) as image:
        mode = "RGBA" if image.has_transparency_data else "L" if image.mode == "L" else "RGB"
        icc_profile = image.info.get("icc_profile") if image.mode in ICC_MODES or mode == "L" else None
        return ImageOps.exif_transpose(image).convert(mode), icc_profile


def encode_image(image: Image.Image, image_format: str, quality: int, icc_profile: bytes | None = None) -> bytes:
    buffer = BytesIO()
    is_gray_webp = image_format == "WEBP" and image.mode == "L"
    image.save(buffer, format=image_format, quality=quality, method=6, icc_profile=None if is_gray_webp else icc_profile)
    return buffer.getvalue()


def convert_image(file: File | IO[bytes], width: int, height: int, is_cover: bool, image_format: str, quality: int) -> tuple[ContentFile, int, int]:
    image, icc_profile = open_image(file)
    ratios = (width / image.width, height / image.height)
    scale = min(1, max(ratios) if is_cover else min(ratios))
    if image_format == "WEBP":
        scale = min(scale, WEBP_MAX_SIDE / max(image.size))
    size = (max(1, round(image.width * scale)), max(1, round(image.height * scale)))
    resized = image.resize(size, Image.Resampling.LANCZOS)
    return ContentFile(encode_image(resized, image_format, quality, icc_profile)), resized.width, resized.height


def compose_image(file: File | IO[bytes], width: int, height: int, image_format: str, quality: int) -> bytes:
    image, _ = open_image(file)
    src = image.convert("RGB")
    back = ImageOps.fit(src, (width, height)).filter(ImageFilter.GaussianBlur(BACKGROUND_BLUR))
    back = ImageEnhance.Brightness(back).enhance(BACKGROUND_BRIGHTNESS)
    front = ImageOps.contain(src, (width, height))
    back.paste(front, ((width - front.width) // 2, (height - front.height) // 2))
    return encode_image(back, image_format, quality)
