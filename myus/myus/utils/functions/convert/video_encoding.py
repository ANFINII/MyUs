import os
import shutil
import subprocess
import tempfile
import time
from dataclasses import dataclass
from django.core.files import File
from django.core.files.storage import default_storage
from .video_converter import VideoConverter
from ...common.logger import log


FIRST_RESOLUTION = "480p"


@dataclass(frozen=True, slots=True)
class VideoConvert:
    video: str
    convert: str


def first_resolution(resolutions: list[str]) -> str:
    return FIRST_RESOLUTION if FIRST_RESOLUTION in resolutions else resolutions[0]


def download_video(video_path: str, tmp_dir: str) -> str:
    input_path = os.path.join(tmp_dir, os.path.basename(video_path))
    with default_storage.open(video_path, "rb") as src, open(input_path, "wb") as dst:
        shutil.copyfileobj(src, dst)
    return input_path


def upload_video_files(output_dir: str, video_dir: str) -> None:
    for name in os.listdir(output_dir):
        save_path = os.path.join(video_dir, name)
        if default_storage.exists(save_path):
            default_storage.delete(save_path)
        with open(os.path.join(output_dir, name), "rb") as f:
            default_storage.save(save_path, File(f))


def convert_video_first(video_path: str) -> VideoConvert:
    """先に1つの画質だけを HLS に変換し、一覧のプレビューの MP4 と一緒に上げる。公開はこの画質で始める"""
    video_dir = os.path.dirname(video_path)
    video_name = os.path.splitext(os.path.basename(video_path))[0]
    start_time = time.time()

    try:
        with tempfile.TemporaryDirectory() as tmp_dir:
            input_path = download_video(video_path, tmp_dir)
            output_dir = os.path.join(tmp_dir, "output")
            converter = VideoConverter()
            resolution = first_resolution(converter.target_resolutions(input_path))
            stats = converter.transcode(input_path, output_dir, [resolution])
            if resolution not in stats["resolutions"]:
                raise ValueError(f"No resolution was converted: {stats['errors']}")

            playlist_path = os.path.join(output_dir, f"{video_name}_{resolution}.m3u8")
            converter.remux_mp4(playlist_path, os.path.join(output_dir, f"{video_name}_convert.mp4"))
            upload_video_files(output_dir, video_dir)

        log.info("encoded first", video_path=video_path, resolution=resolution, duration_sec=round(time.time() - start_time, 2))
        return VideoConvert(
            video=os.path.join(video_dir, f"{video_name}_{resolution}.m3u8"),
            convert=os.path.join(video_dir, f"{video_name}_convert.mp4"),
        )
    except Exception as e:
        log.error("encode failed", exc=e, video_path=video_path)
        return VideoConvert(video="", convert="")


def convert_video_rest(video_path: str) -> str:
    """残りの画質を HLS に変換し、全部の画質をまとめたマスタープレイリストと場面の画像を上げて、マスタープレイリストのパスを返す"""
    video_dir = os.path.dirname(video_path)
    video_name = os.path.splitext(os.path.basename(video_path))[0]
    start_time = time.time()

    try:
        with tempfile.TemporaryDirectory() as tmp_dir:
            input_path = download_video(video_path, tmp_dir)
            output_dir = os.path.join(tmp_dir, "output")
            os.makedirs(output_dir)
            converter = VideoConverter()
            resolutions = converter.target_resolutions(input_path)
            first = first_resolution(resolutions)
            rest = [r for r in resolutions if r != first]
            stats = converter.transcode(input_path, output_dir, rest)
            if len(stats["errors"]) > 0:
                log.warning("encode failed", video_path=video_path, errors=stats["errors"])

            converted = [r for r in resolutions if r == first or r in stats["resolutions"]]
            converter.create_master_playlist(video_name, converted, output_dir)
            try:
                converter.create_scene_file(input_path, output_dir, video_name)
            except (OSError, ValueError, subprocess.SubprocessError) as e:
                log.error("generate failed", exc=e, video_path=video_path)
            upload_video_files(output_dir, video_dir)

        log.info("encoded rest", video_path=video_path, resolutions=converted, duration_sec=round(time.time() - start_time, 2))
        return os.path.join(video_dir, f"{video_name}_master.m3u8")
    except Exception as e:
        log.error("encode failed", exc=e, video_path=video_path)
        return ""
