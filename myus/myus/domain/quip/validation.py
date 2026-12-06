from myus.utils.common.result import Result, ValidationError
from .data import QuipData, QuipNoteData


QUIP_TEXT_MAX = 300
QUIP_IMAGE_MAX_COUNT = 4
QUIP_NOTE_MAX_COUNT = 5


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

    return validate_note_count(len(obj.notes))


def validate_text(text: str, image_count: int) -> Result[None, ValidationError]:
    if len(text.strip()) == 0 and image_count == 0:
        return Result.err(ValidationError("error.textRequired"))

    if len(text) > QUIP_TEXT_MAX:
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
