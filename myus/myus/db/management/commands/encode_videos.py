from typing import Any
import time
from django.core.management.base import BaseCommand, CommandParser
from myus.usecase.encode.core import encode_audios, encode_videos, upgrade_videos
from myus.utils.common.logger import log


class Command(BaseCommand):
    help = "まだ変換していない動画を古い順に HLS に、オーディオを MP3 に変換する。待っている動画が無いときに、残りの画質を足す。--once が無ければ繰り返す（worker）"

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("--limit", type=int, default=1, help="一度に処理する最大件数")
        parser.add_argument("--interval", type=int, default=5, help="繰り返すときの間隔（秒）")
        parser.add_argument("--once", action="store_true", help="1回だけ処理して終わる")
        parser.add_argument("--exit-idle", action="store_true", help="変換するものが無くなったら終わる")

    def handle(self, *args: Any, **options: Any) -> None:
        while True:
            video_count = 0
            video_ret = encode_videos(options["limit"])
            if video_ret.is_err:
                log.error("command failed", error=video_ret.err_value.message)
            else:
                video_count = video_ret.ok_value
                if video_count > 0:
                    log.info("processed", media_type="video", count=video_count)

            audio_count = 0
            audio_ret = encode_audios(options["limit"])
            if audio_ret.is_err:
                log.error("command failed", error=audio_ret.err_value.message)
            else:
                audio_count = audio_ret.ok_value
                if audio_count > 0:
                    log.info("processed", media_type="audio", count=audio_count)

            upgrade_count = 0
            if video_count == 0:
                upgrade_ret = upgrade_videos(options["limit"])
                if upgrade_ret.is_err:
                    log.error("command failed", error=upgrade_ret.err_value.message)
                else:
                    upgrade_count = upgrade_ret.ok_value
                    if upgrade_count > 0:
                        log.info("upgraded", media_type="video", count=upgrade_count)

            if options["once"]:
                return

            if options["exit_idle"] and video_count + audio_count + upgrade_count == 0:
                return

            time.sleep(options["interval"])
