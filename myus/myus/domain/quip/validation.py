import re
from myus.domain.hashtag.validation import ALLOWED_PATTERN, HASHTAG_MAX_LENGTH
from myus.utils.common.result import Result, ValidationError
from .data import QuipData, QuipNoteData


QUIP_TEXT_MAX = 300
QUIP_TEXT_RAW_MAX = 2000
QUIP_LINK_MAX_COUNT = 3
QUIP_LINK_MAX_LENGTH = 500
URL_PATTERN = re.compile(r"https?://\S+")
QUIP_IMAGE_MAX_COUNT = 4
QUIP_NOTE_MAX_COUNT = 5


def text_length(text: str) -> int:
    links = [m.group() for m in URL_PATTERN.finditer(text)][:QUIP_LINK_MAX_COUNT]
    for link in links:
        text = text.replace(link, link[QUIP_LINK_MAX_LENGTH:], 1)

    return len(text.strip())


def validate(obj: QuipData) -> Result[None, ValidationError]:
    text_ret = validate_text(obj.text, len(obj.images))
    if text_ret.is_err:
        return text_ret

    image_ret = validate_image_count(len(obj.images))
    if image_ret.is_err:
        return image_ret

    for note in obj.notes:
        note_ret = validate_note(note)
        if note_ret.is_err:
            return note_ret

    note_count_ret = validate_note_count(len(obj.notes))
    if note_count_ret.is_err:
        return note_count_ret

    return validate_hashtags(obj.hashtags)


def validate_text(text: str, image_count: int) -> Result[None, ValidationError]:
    if len(text.strip()) == 0 and image_count == 0:
        return Result.err(ValidationError("error.textRequired"))

    if text_length(text) > QUIP_TEXT_MAX:
        return Result.err(ValidationError("error.textLength"))

    return Result.ok(None)


def validate_note(obj: QuipNoteData) -> Result[None, ValidationError]:
    if len(obj.text.strip()) == 0:
        return Result.err(ValidationError("error.textRequired"))

    if len(obj.text) > QUIP_TEXT_MAX:
        return Result.err(ValidationError("error.textLength"))

    return Result.ok(None)


def validate_image_count(count: int) -> Result[None, ValidationError]:
    if count > QUIP_IMAGE_MAX_COUNT:
        return Result.err(ValidationError("error.imageLimit"))

    return Result.ok(None)


def validate_note_count(count: int) -> Result[None, ValidationError]:
    if count > QUIP_NOTE_MAX_COUNT:
        return Result.err(ValidationError("error.noteLimit"))

    return Result.ok(None)


def validate_hashtags(names: list[str]) -> Result[None, ValidationError]:
    for name in names:
        if len(name) == 0 or len(name) > HASHTAG_MAX_LENGTH:
            return Result.err(ValidationError("error.nameLength"))

        if ALLOWED_PATTERN.match(name) is None:
            return Result.err(ValidationError("error.nameInvalid"))

    if len(set(names)) != len(names):
        return Result.err(ValidationError("error.nameInvalid"))

    return Result.ok(None)
