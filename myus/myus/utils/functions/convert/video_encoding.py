import os
import shutil
import tempfile
import time
from dataclasses import dataclass
from typing import Any
from django.core.files import File
from django.core.files.storage import default_storage
from .video_converter import VideoConverter
from ...common.logger import log


@dataclass(frozen=True, slots=True)
class VideoConvert:
    video: str
    convert: str


def convert_video(video_path: str) -> VideoConvert:
    """保存済み動画を一時フォルダでエンコードして保存先に上げ、master.m3u8とconvert.mp4の相対パスを返す"""
    video_dir = os.path.dirname(video_path)
    video_name = os.path.splitext(os.path.basename(video_path))[0]

    try:
        with tempfile.TemporaryDirectory() as tmp_dir:
            convert_path = os.path.join(tmp_dir, os.path.basename(video_path))
            with default_storage.open(video_path, "rb") as src, open(convert_path, "wb") as dst:
                shutil.copyfileobj(src, dst)

            output_dir = os.path.join(tmp_dir, "output")
            encode_video(convert_path=convert_path, output_dir=output_dir)
            for name in os.listdir(output_dir):
                save_path = os.path.join(video_dir, name)
                if default_storage.exists(save_path):
                    default_storage.delete(save_path)
                with open(os.path.join(output_dir, name), "rb") as f:
                    default_storage.save(save_path, File(f))

        return VideoConvert(
            video=os.path.join(video_dir, f"{video_name}_master.m3u8"),
            convert=os.path.join(video_dir, f"{video_name}_convert.mp4"),
        )
    except Exception as e:
        log.error("encode failed", exc=e, video_path=video_path)
        return VideoConvert(video="", convert="")


def encode_video(convert_path: str, output_dir: str) -> dict[str, Any]:
    """
    動画をエンコードして統計情報を返す

    Args:
        convert_path: 変換元の動画ファイルパス
        output_dir: 出力先ディレクトリ

    Returns:
        エンコード統計情報の辞書

    Raises:
        ValueError: ファイルが存在しない場合や変換に失敗した場合
    """
    # ファイル存在チェック
    if not os.path.exists(convert_path):
        raise ValueError(f"Video file not found: {convert_path}")

    # エンコード開始時刻を記録
    encode_start_time = time.time()
    log.info(
        "========== エンコード開始 ==========",
        name=os.path.basename(convert_path),
        size=f"{os.path.getsize(convert_path) / 1024 / 1024:.2f} MB",
        start_time=time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(encode_start_time))
    )

    # 動画変換実行
    converter = VideoConverter()
    conversion_stats = converter.transcode(input_path=convert_path, output_dir=output_dir, resolutions=None)
    if conversion_stats.get("hls_path") is None:
        raise ValueError(f"No resolution was converted: {conversion_stats.get('errors', [])}")

    # エンコード終了時刻を記録
    encode_end_time = time.time()
    encode_duration = encode_end_time - encode_start_time

    log.info(
        "========== エンコード完了 ==========",
        end_time=time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(encode_end_time)),
        duration_sec=f"{encode_duration:.2f}秒",
        duration_min=f"{encode_duration/60:.2f}分",
        resolutions=list(conversion_stats.get('resolutions', {}).keys())
    )

    # 各解像度の処理時間
    log.info("--- processing time by resolution ---")
    if 'resolutions' in conversion_stats:
        for res, info in conversion_stats['resolutions'].items():
            log.info(f"  {res}: {info.get('time', 0):.2f}秒 (エンコーダ: {info.get('encoder', 'unknown')})")

    log.info(f"ハードウェア使用統計: {conversion_stats.get('hardware_used', {})}")

    # 統計情報に処理時間を追加
    conversion_stats.update({
        'encode_duration': encode_duration,
        'encode_start_time': encode_start_time,
        'encode_end_time': encode_end_time
    })

    return conversion_stats
