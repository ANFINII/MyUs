from dataclasses import replace
from myus.domain.media.audio.interface import AudioInterface
from myus.domain.media.video.interface import VideoInterface
from myus.injectors.container import injector
from myus.utils.common.logger import log
from myus.utils.common.result import FatalError, Result
from myus.utils.enum.media import EncodeStatus
from myus.utils.enum.notification import NotificationObjectType, NotificationTypeNo
from myus.utils.functions.convert.audio_converter import AudioConvert
from myus.utils.functions.convert.video_encoding import VideoConvert
from ..notification.convert import create_notification_data, create_publish_notification_data


@Result.shield_exception()
def save_encoded_video_data(video_id: int, result: VideoConvert) -> Result[None, FatalError]:
    repo = injector.get(VideoInterface)
    videos_ret = repo.bulk_get([video_id])
    if videos_ret.is_err:
        return Result.err(videos_ret.err_value)

    videos = videos_ret.ok_value
    if len(videos) == 0:
        log.info("not found", video_id=video_id)
        return Result.ok(None)

    video = videos[0]
    save_ret = repo.bulk_save([replace(video, video=result.video, convert=result.convert, encode_status=EncodeStatus.UPGRADING)])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    if video.is_published:
        notification_ret = create_notification_data(video.channel.owner.id, 0, NotificationTypeNo.VIDEO, video.id, NotificationObjectType.VIDEO)
        if notification_ret.is_err:
            log.error("create failed", error=notification_ret.err_value.message, object_type=NotificationObjectType.VIDEO.value, object_id=video.id)

    return Result.ok(None)


@Result.shield_exception()
def save_upgraded_video_data(video_id: int, video: str) -> Result[None, FatalError]:
    repo = injector.get(VideoInterface)
    videos_ret = repo.bulk_get([video_id])
    if videos_ret.is_err:
        return Result.err(videos_ret.err_value)

    videos = videos_ret.ok_value
    if len(videos) == 0:
        log.info("not found", video_id=video_id)
        return Result.ok(None)

    obj = videos[0]
    if obj.encode_status != EncodeStatus.UPGRADING:
        log.info("not upgrading", video_id=video_id)
        return Result.ok(None)

    save_ret = repo.bulk_save([replace(obj, video=video, encode_status=EncodeStatus.DONE)])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_encode_failed_data(video_id: int) -> Result[None, FatalError]:
    repo = injector.get(VideoInterface)
    videos_ret = repo.bulk_get([video_id])
    if videos_ret.is_err:
        return Result.err(videos_ret.err_value)

    videos = videos_ret.ok_value
    if len(videos) == 0:
        log.info("not found", video_id=video_id)
        return Result.ok(None)

    save_ret = repo.bulk_save([replace(videos[0], encode_status=EncodeStatus.FAILED)])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)


@Result.shield_exception()
def save_encoded_audio_data(audio_id: int, original: str, result: AudioConvert) -> Result[bool, FatalError]:
    repo = injector.get(AudioInterface)
    audios_ret = repo.bulk_get([audio_id])
    if audios_ret.is_err:
        return Result.err(audios_ret.err_value)

    audios = audios_ret.ok_value
    if len(audios) == 0:
        log.info("not found", audio_id=audio_id)
        return Result.ok(False)

    audio = audios[0]
    if audio.audio != original:
        log.info("replaced", audio_id=audio_id)
        return Result.ok(False)

    save_ret = repo.bulk_save([replace(audio, audio=result.audio, gain=result.gain, encode_status=EncodeStatus.DONE)])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    if audio.is_published:
        notification_ret = create_publish_notification_data(audio.channel.owner.id, NotificationTypeNo.AUDIO, audio.id, NotificationObjectType.AUDIO)
        if notification_ret.is_err:
            log.error("create failed", error=notification_ret.err_value.message, object_type=NotificationObjectType.AUDIO.value, object_id=audio.id)

    return Result.ok(True)


@Result.shield_exception()
def save_audio_encode_failed_data(audio_id: int, original: str, encode_status: EncodeStatus) -> Result[None, FatalError]:
    repo = injector.get(AudioInterface)
    audios_ret = repo.bulk_get([audio_id])
    if audios_ret.is_err:
        return Result.err(audios_ret.err_value)

    audios = audios_ret.ok_value
    if len(audios) == 0:
        log.info("not found", audio_id=audio_id)
        return Result.ok(None)

    audio = audios[0]
    if audio.audio != original:
        log.info("replaced", audio_id=audio_id)
        return Result.ok(None)

    save_ret = repo.bulk_save([replace(audio, encode_status=encode_status)])
    if save_ret.is_err:
        return Result.err(save_ret.err_value)

    return Result.ok(None)
