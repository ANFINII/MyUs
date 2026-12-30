import asyncio
import json
import math
import multiprocessing
import os
import platform
import psutil
import shutil
import subprocess
import time
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path
from typing import Any
from ...common.logger import log


@dataclass
class OptimizedProfile:
    resolution: str
    width: int
    height: int
    bitrate: str
    max_bitrate: str
    buffer_size: str
    audio_bitrate: str
    preset: str = "p7"  # 最速プリセット
    crf: int = 25  # 少し品質を下げて速度優先
    gop_size: int = 60  # GOPサイズを増やして高速化
    threads: int = 0  # 0=auto


@dataclass
class HardwareAccelerator:
    """ハードウェアアクセラレーション設定"""
    name: str
    decoder: str | None = None
    encoder: str = "libx264"
    input_args: list[str] = field(default_factory=list)
    output_args: list[str] = field(default_factory=list)
    scale_filter: str = "scale"
    priority: int = 0  # 優先度（高いほど優先）


class VideoConverter:
    """最速動画変換クラス"""

    ENCODER_CHECK_TIMEOUT = 5
    PROBE_TIMEOUT = 60
    MP4_TIMEOUT = 600
    MIN_ENCODE_TIMEOUT = 600
    ENCODE_TIMEOUT_RATE = 10
    SCENE_TIMEOUT = 600
    SCENE_COLUMNS = 10
    SCENE_MAX_COUNT = 100
    SCENE_WIDTH = 160
    SCENE_HEIGHT = 90

    # 最適化プロファイル（品質と速度のバランス調整）
    PROFILES = {
        '240p': OptimizedProfile('240p', 426, 240, '350k', '500k', '700k', '48k', 'p7', 30, 48),
        '480p': OptimizedProfile('480p', 854, 480, '1200k', '1800k', '2400k', '96k', 'p7', 28, 48),
        '720p': OptimizedProfile('720p', 1280, 720, '2500k', '3750k', '5000k', '128k', 'p7', 26, 48),
        '1080p': OptimizedProfile('1080p', 1920, 1080, '5000k', '7500k', '10000k', '192k', 'p7', 25, 48),
    }

    # ハードウェアアクセラレーター定義
    ACCELERATORS = {
        'nvidia': HardwareAccelerator(
            name='NVIDIA NVENC',
            decoder='h264_cuvid',
            encoder='h264_nvenc',
            input_args=['-hwaccel', 'cuda', '-hwaccel_output_format', 'cuda', '-hwaccel_device', '0'],
            output_args=[
                '-rc', 'vbr',
                '-rc-lookahead', '16',  # 低減して高速化
                '-temporal-aq', '1',
                '-spatial-aq', '1',
                '-aq-strength', '6',  # 低減
                '-b_ref_mode', 'disabled',  # 無効化して高速化
                '-dpb_size', '2',  # 低減
                '-refs', '2',  # 参照フレーム削減
                '-bf', '0',  # Bフレーム無効化
            ],
            scale_filter='scale_cuda',
            priority=100
        ),
        'videotoolbox': HardwareAccelerator(
            name='Apple VideoToolbox',
            decoder='h264',
            encoder='h264_videotoolbox',
            input_args=['-hwaccel', 'videotoolbox'],
            output_args=[
                '-realtime', '1',  # リアルタイムモード
                '-compression_level', '0.5',  # 圧縮レベル下げる
                '-max_slice_bytes', '-1',
                '-allow_sw', '1',
                '-prio_speed', '1',  # 速度優先
            ],
            scale_filter='scale',
            priority=90
        ),
        'qsv': HardwareAccelerator(
            name='Intel Quick Sync',
            decoder='h264_qsv',
            encoder='h264_qsv',
            input_args=['-hwaccel', 'qsv', '-hwaccel_output_format', 'qsv', '-qsv_device', '/dev/dri/renderD128'],
            output_args=[
                '-preset', 'veryfast',
                '-look_ahead', '0',  # 無効化
                '-async_depth', '4',  # 非同期深度
                '-g', '120',  # GOPサイズ増加
            ],
            scale_filter='scale_qsv',
            priority=80
        ),
        'amf': HardwareAccelerator(
            name='AMD AMF',
            decoder='h264',
            encoder='h264_amf',
            input_args=[],
            output_args=[
                '-quality', 'speed',
                '-rc', 'vbr_peak',
                '-preanalysis', 'false',  # 無効化して高速化
                '-b_frame_delta_qp', '4',
                '-ref_b_frame_delta_qp', '4',
            ],
            scale_filter='scale',
            priority=70
        ),
    }

    def __init__(self, force_cpu: bool = False, max_parallel_gpus: int = 8) -> None:
        """
        初期化

        Args:
            force_cpu: CPU処理を強制
            max_parallel_gpus: GPU並列処理の最大数
        """
        self.force_cpu = force_cpu
        self.max_parallel_gpus = max_parallel_gpus
        self.ffmpeg_path = shutil.which('ffmpeg') or 'ffmpeg'
        self.ffprobe_path = shutil.which('ffprobe') or 'ffprobe'
        self.available_accelerators = self._detect_hardware_accelerators() # ハードウェア検出
        self.optimal_workers = self._calculate_optimal_workers() # 最適な並列数を計算（増加）
        self._gpu_semaphore = asyncio.Semaphore(max_parallel_gpus) # GPU使用カウンター（複数GPU対応）

        # CPU使用セマフォ（CPUコア数に基づく）
        cpu_cores = multiprocessing.cpu_count()
        self._cpu_semaphore = asyncio.Semaphore(cpu_cores)

    def _detect_hardware_accelerators(self) -> list[HardwareAccelerator]:
        """利用可能なハードウェアアクセラレーターを検出"""
        if self.force_cpu:
            return []

        available = []

        # NVIDIA GPU
        if self._check_nvidia_gpu():
            available.append(self.ACCELERATORS['nvidia'])

        # macOS VideoToolbox
        if platform.system() == 'Darwin':
            available.append(self.ACCELERATORS['videotoolbox'])

        # Intel QSV
        if self._check_intel_qsv():
            available.append(self.ACCELERATORS['qsv'])

        # AMD AMF
        if platform.system() == 'Windows' and self._check_amd_gpu():
            available.append(self.ACCELERATORS['amf'])

        # 優先度でソート
        available.sort(key=lambda x: x.priority, reverse=True)

        if available:
            log.info(f"検出されたアクセラレーター: {[a.name for a in available]}")
        else:
            log.info("no hardware accelerator, using CPU")

        return available

    def _check_nvidia_gpu(self) -> bool:
        """NVIDIA GPU検出"""
        try:
            result = subprocess.run(
                ['nvidia-smi', '--query-gpu=name,memory.total', '--format=csv,noheader'],
                capture_output=True,
                text=True,
                timeout=5
            )
            if result.returncode == 0:
                gpu_info = result.stdout.strip()
                log.info(f"NVIDIA GPU検出: {gpu_info}")

                # NVENCサポート確認
                nvenc_check = subprocess.run(
                    [self.ffmpeg_path, '-hide_banner', '-encoders'],
                    capture_output=True,
                    text=True,
                    timeout=self.ENCODER_CHECK_TIMEOUT
                )
                if 'h264_nvenc' in nvenc_check.stdout:
                    return True

        except (OSError, subprocess.SubprocessError):
            pass  # NVIDIA GPUなし

        return False

    def _check_intel_qsv(self) -> bool:
        """Intel QSV検出"""
        try:
            # QSVエンコーダー確認
            result = subprocess.run(
                [self.ffmpeg_path, '-hide_banner', '-encoders'],
                capture_output=True,
                text=True,
                timeout=self.ENCODER_CHECK_TIMEOUT
            )
            return 'h264_qsv' in result.stdout
        except (OSError, subprocess.SubprocessError) as e:
            log.error("detection failed", exc=e)
            return False

    def _check_amd_gpu(self) -> bool:
        """AMD GPU検出"""
        if platform.system() != 'Windows':
            return False

        try:
            import wmi
        except ImportError:
            log.debug("wmi module not available")
            return False

        try:
            c = wmi.WMI()
            for gpu in c.Win32_VideoController():
                if 'AMD' in gpu.Name or 'Radeon' in gpu.Name:
                    return True
        except wmi.x_wmi as e:
            log.error("detection failed", exc=e)
        return False

    def _calculate_optimal_workers(self) -> int:
        """最適な並列処理数を計算（改善版）"""
        cpu_count = os.cpu_count() or 4
        memory_gb = psutil.virtual_memory().total / (1024**3)
        memory_limited_workers = int(memory_gb / 1.5) # メモリ制約（1プロセスあたり1.5GB想定）
        cpu_limited_workers = int(cpu_count * 1.5) # CPU制約（コア数の1.5倍まで）

        # GPU使用時はより多くの並列処理
        if self.available_accelerators:
            cpu_limited_workers = min(cpu_limited_workers, 12)

        optimal = min(memory_limited_workers, cpu_limited_workers, 16)
        log.info(f"最適並列数: {optimal} (CPU: {cpu_count}, Memory: {memory_gb:.1f}GB)")

        return max(optimal, 4)

    @lru_cache(maxsize=64)
    def _get_video_metadata(self, input_path: str) -> dict:
        """動画メタデータ取得（キャッシュ付き）"""
        cmd = [
            self.ffprobe_path,
            '-v', 'quiet',
            '-protocol_whitelist', 'file',
            '-print_format', 'json',
            '-show_format',
            '-show_streams',
            input_path
        ]

        result = subprocess.run(cmd, capture_output=True, text=True, timeout=self.PROBE_TIMEOUT)
        if result.returncode != 0:
            raise ValueError(f"動画情報取得失敗: {input_path}")

        metadata: dict[str, Any] = json.loads(result.stdout)
        return metadata

    def _input_args(self, input_path: str, accelerator: HardwareAccelerator | None) -> list[str]:
        cmd = [self.ffmpeg_path, '-hide_banner', '-loglevel', 'error', '-nostats']
        if accelerator:
            cmd.extend(accelerator.input_args)
        cmd.extend([
            '-thread_queue_size', '4096',  # 入力キューサイズ増加
            '-protocol_whitelist', 'file',
            '-i', input_path,
            '-y',
        ])
        return cmd

    def _is_portrait(self, input_path: str) -> bool:
        """回転を反映した表示の形が縦長か"""

        metadata = self._get_video_metadata(input_path)
        stream = next((s for s in metadata['streams'] if s['codec_type'] == 'video'), None)
        if not stream:
            return False

        width, height = int(stream.get('width', 0)), int(stream.get('height', 0))
        rotation = next((int(x['rotation']) for x in stream.get('side_data_list', []) if 'rotation' in x), 0)
        if abs(rotation) % 180 == 90:
            width, height = height, width
        return height > width

    def _color_filter(self, input_path: str) -> str:
        """8bit の 4:2:0 にそろえ、HDR は SDR に変換するフィルター"""

        metadata = self._get_video_metadata(input_path)
        stream = next((s for s in metadata['streams'] if s['codec_type'] == 'video'), None)
        is_hdr = (
            stream is not None
            and stream.get('color_transfer') in ('arib-std-b67', 'smpte2084')
            and stream.get('color_primaries') == 'bt2020'
            and stream.get('color_space') in ('bt2020nc', 'bt2020c')
        )
        if not is_hdr:
            return "format=yuv420p"
        return "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p"

    def _box(self, profile: OptimizedProfile, is_portrait: bool) -> tuple[int, int]:
        return (profile.height, profile.width) if is_portrait else (profile.width, profile.height)

    def _scale_filter(self, input_path: str, profile: OptimizedProfile, accelerator: HardwareAccelerator | None) -> str:
        is_portrait = self._is_portrait(input_path)
        width, height = self._box(profile, is_portrait)
        if accelerator and accelerator.scale_filter != 'scale':
            scale_filter = f"{accelerator.scale_filter}={width}:{height}:force_original_aspect_ratio=decrease"
            if 'cuda' in accelerator.scale_filter:
                scale_filter += ":interp_algo=bilinear"  # より高速
            return scale_filter
        return f"scale={width}:{height}:force_original_aspect_ratio=decrease:force_divisible_by=2:flags=bilinear,{self._color_filter(input_path)}"

    def _output_args(
        self,
        output_path: str,
        profile: OptimizedProfile,
        segment_pattern: str,
        accelerator: HardwareAccelerator | None,
    ) -> list[str]:
        encoder = accelerator.encoder if accelerator else 'libx264'
        cmd = ['-c:v', encoder]

        # ビットレート設定
        cmd.extend([
            '-b:v', profile.bitrate,
            '-maxrate', profile.max_bitrate,
            '-bufsize', profile.buffer_size,
        ])

        # エンコーダー固有設定
        if accelerator:
            if 'nvenc' in encoder:
                cmd.extend([
                    '-preset', profile.preset,
                    '-profile:v', 'baseline',  # 互換性と速度優先
                    '-level', '4.0',
                    '-cq', str(profile.crf + 2),  # 品質を少し下げる
                    '-weighted_pred', '0',  # 無効化
                    '-nonref_p', '1',  # 非参照Pフレーム使用
                ])
            elif 'videotoolbox' in encoder:
                cmd.extend([
                    '-profile:v', 'baseline',
                    '-level', '4.0',
                ])
            cmd.extend(accelerator.output_args)
        else:
            # CPU (x264)超高速設定
            cmd.extend([
                '-preset', 'ultrafast',  # 最速プリセット
                '-tune', 'fastdecode',  # デコード最適化
                '-profile:v', 'baseline',  # シンプルなプロファイル
                '-level', '4.0',
                '-crf', str(profile.crf + 2),
                '-x264-params', f'threads={profile.threads}:lookahead_threads=2:sliced_threads=1:ref=1:me=dia:subme=0:bframes=0:b-adapt=0:mixed-refs=0:trellis=0:weightp=0:scenecut=0:no-deblock=1',
            ])

        # GOP設定（HLS用）
        cmd.extend([
            '-g', str(profile.gop_size),
            '-keyint_min', str(profile.gop_size),
            '-sc_threshold', '0',
        ])

        # 音声設定
        cmd.extend([
            '-c:a', 'aac',
            '-b:a', profile.audio_bitrate,
            '-ar', '44100',
            '-ac', '2',
            '-aac_coder', 'fast',  # 高速AACエンコーダー
        ])

        # HLS出力設定
        cmd.extend([
            '-f', 'hls',
            '-hls_time', '2',  # セグメント時間を短くして品質切り替えを高速化
            '-hls_list_size', '0',
            '-hls_segment_type', 'mpegts',
            '-hls_flags', 'independent_segments',
            '-hls_playlist_type', 'vod',
            '-hls_segment_filename', segment_pattern,
            output_path
        ])
        return cmd

    def _build_command(
        self,
        input_path: str,
        output_path: str,
        profile: OptimizedProfile,
        segment_pattern: str,
        accelerator: HardwareAccelerator | None = None
    ) -> list[str]:
        """1つの解像度に変換するコマンド"""

        cmd = self._input_args(input_path, accelerator)
        cmd.extend([
            '-map', '0:v:0',  # 最初の映像ストリームのみ
            '-map', '0:a:0?',  # 最初の音声ストリーム（あれば）
            '-vf', self._scale_filter(input_path, profile, accelerator),
        ])
        cmd.extend(self._output_args(output_path, profile, segment_pattern, accelerator))
        cmd.extend(['-threads', '0'])
        return cmd

    def _build_rest_command(self, input_path: str, output_dir: str, profiles: list[OptimizedProfile], duration: float) -> list[str]:
        """元の動画を1回だけデコードし、複数の解像度の HLS と場面の画像を1つのコマンドで作る"""

        base_name = Path(input_path).stem
        labels = [f"v{i}" for i in range(len(profiles))]
        is_scene = duration > 0
        split_outputs = [f"[{label}_in]" for label in labels] + (["[scene_in]"] if is_scene else [])
        filters = [f"[0:v:0]split={len(split_outputs)}" + "".join(split_outputs)]
        for label, profile in zip(labels, profiles):
            filters.append(f"[{label}_in]{self._scale_filter(input_path, profile, None)}[{label}]")
        if is_scene:
            interval = max(1, math.ceil(duration / self.SCENE_MAX_COUNT))
            count = min(self.SCENE_MAX_COUNT, math.ceil(duration / interval))
            rows = math.ceil(count / self.SCENE_COLUMNS)
            size = f"{self.SCENE_WIDTH}:{self.SCENE_HEIGHT}"
            filters.append(f"[scene_in]fps=1/{interval},scale={size}:force_original_aspect_ratio=decrease:force_divisible_by=2,{self._color_filter(input_path)},pad={size}:(ow-iw)/2:(oh-ih)/2,tile={self.SCENE_COLUMNS}x{rows}[scene]")

        cmd = self._input_args(input_path, None)
        cmd.extend(['-filter_complex', ";".join(filters)])
        for label, profile in zip(labels, profiles):
            output_path = os.path.join(output_dir, f"{base_name}_{profile.resolution}.m3u8")
            segment_pattern = os.path.join(output_dir, f"{base_name}_{profile.resolution}_%05d.ts")
            cmd.extend(['-map', f"[{label}]", '-map', '0:a:0?', '-max_interleave_delta', '0'])
            cmd.extend(self._output_args(output_path, profile, segment_pattern, None))
        if is_scene:
            cmd.extend(['-map', '[scene]', '-frames:v', '1', '-q:v', '5', os.path.join(output_dir, f"{base_name}_scene.jpg")])
        return cmd

    async def _convert_single_resolution_async(
        self,
        input_path: str,
        output_dir: str,
        profile: OptimizedProfile,
        timeout: float,
        accelerator: HardwareAccelerator | None = None,
    ) -> tuple[str, float, dict]:
        """非同期単一解像度変換"""

        start_time = time.time()
        stats = {'encoder': 'cpu', 'gpu_used': False}
        base_name = Path(input_path).stem
        output_path = os.path.join(output_dir, f"{base_name}_{profile.resolution}.m3u8")
        segment_pattern = os.path.join(output_dir, f"{base_name}_{profile.resolution}_%05d.ts")

        # リソース制限（GPU/CPU）
        resource_lock = None
        if accelerator:
            resource_lock = await self._gpu_semaphore.acquire()
            stats['encoder'] = accelerator.encoder
            stats['gpu_used'] = True
        else:
            resource_lock = await self._cpu_semaphore.acquire()

        try:
            cmd = self._build_command(input_path, output_path, profile, segment_pattern, accelerator)

            # 非同期実行（優先度設定）
            if platform.system() != 'Windows':
                # Unix系の場合、nice値を設定
                cmd = ['nice', '-n', '-5'] + cmd

            process = await asyncio.create_subprocess_exec(
                *cmd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
                limit=1024*1024*10  # バッファサイズ増加
            )

            try:
                _, stderr = await asyncio.wait_for(process.communicate(), timeout=timeout)
            except (asyncio.CancelledError, asyncio.TimeoutError):
                process.kill()
                await process.wait()
                raise

            if process.returncode != 0:
                raise RuntimeError(f"Video conversion failed: {profile.resolution} {stderr.decode(errors='replace')[-500:]}")

            elapsed = time.time() - start_time
            stats['time'] = elapsed
            return profile.resolution, elapsed, stats

        finally:
            if accelerator and resource_lock:
                self._gpu_semaphore.release()
            elif not accelerator and resource_lock:
                self._cpu_semaphore.release()

    def target_resolutions(self, input_path: str) -> list[str]:
        """元の動画の短い辺から、変換する解像度を低い順に決める"""

        metadata = self._get_video_metadata(input_path)
        video_stream = next((s for s in metadata['streams'] if s['codec_type'] == 'video'), None)
        if not video_stream:
            raise ValueError("映像ストリームが見つかりません")

        original_height = min(int(video_stream.get('width', 0)), int(video_stream.get('height', 0)))
        resolutions = []
        for res, profile in self.PROFILES.items():
            if profile.height <= original_height:
                resolutions.append(res)
            if profile.height >= original_height * 1.2:  # 1.2倍で打ち切り
                break
        return resolutions

    def duration(self, input_path: str) -> float:
        """動画の長さ（秒）"""

        metadata = self._get_video_metadata(input_path)
        return float(metadata.get('format', {}).get('duration', 0) or 0)

    async def convert_async(self, input_path: str, output_dir: str, resolutions: list[str]) -> dict:
        """指定した解像度を並列で HLS に変換する"""

        start_time = time.time()
        Path(output_dir).mkdir(parents=True, exist_ok=True)
        timeout = max(self.MIN_ENCODE_TIMEOUT, self.duration(input_path) * self.ENCODE_TIMEOUT_RATE)
        accelerator = self.available_accelerators[0] if self.available_accelerators else None
        profiles = [self.PROFILES[res] for res in resolutions if res in self.PROFILES]
        tasks = [self._convert_single_resolution_async(input_path, output_dir, profile, timeout, accelerator) for profile in profiles]
        results: list[tuple[str, float, dict] | BaseException] = await asyncio.gather(*tasks, return_exceptions=True)

        conversion_stats: dict[str, Any] = {
            'resolutions': {},
            'total_time': 0.0,
            'errors': []
        }
        for result in results:
            if isinstance(result, BaseException):
                conversion_stats['errors'].append(repr(result))
            else:
                resolution, elapsed, stats = result
                conversion_stats['resolutions'][resolution] = {'time': elapsed, 'encoder': stats['encoder']}

        conversion_stats['total_time'] = time.time() - start_time
        return conversion_stats

    def transcode_rest(self, input_path: str, output_dir: str, resolutions: list[str]) -> dict:
        """残りの解像度と場面の画像を、元の動画を1回だけデコードして作る。GPU を使うときは解像度ごとに変換する"""

        if self.available_accelerators:
            accelerated_stats = self.transcode(input_path, output_dir, resolutions)
            self.create_scene_file(input_path, output_dir, Path(input_path).stem)
            return accelerated_stats

        start_time = time.time()
        Path(output_dir).mkdir(parents=True, exist_ok=True)
        profiles = [self.PROFILES[res] for res in resolutions if res in self.PROFILES]
        duration = self.duration(input_path)
        stats: dict[str, Any] = {'resolutions': {}, 'total_time': 0.0, 'errors': []}
        cmd = self._build_rest_command(input_path, output_dir, profiles, duration)
        if platform.system() != 'Windows':
            cmd = ['nice', '-n', '-5'] + cmd

        timeout = max(self.MIN_ENCODE_TIMEOUT, duration * self.ENCODE_TIMEOUT_RATE) * max(len(profiles), 1)
        try:
            result = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, timeout=timeout)
        except subprocess.TimeoutExpired as e:
            stats['errors'].append(repr(e))
            return stats

        elapsed = time.time() - start_time
        if result.returncode != 0:
            stats['errors'].append(result.stderr.decode(errors="replace")[-500:])
            return stats

        for profile in profiles:
            stats['resolutions'][profile.resolution] = {'time': elapsed, 'encoder': 'libx264'}
        stats['total_time'] = elapsed
        return stats

    def create_scene_file(self, input_path: str, output_dir: str, base_name: str) -> None:
        """シークバーに出す場面の画像を、横に並べた1枚の画像にする"""

        duration = self.duration(input_path)
        if duration <= 0:
            return

        interval = max(1, math.ceil(duration / self.SCENE_MAX_COUNT))
        count = min(self.SCENE_MAX_COUNT, math.ceil(duration / interval))
        rows = math.ceil(count / self.SCENE_COLUMNS)
        scene_path = os.path.join(output_dir, f"{base_name}_scene.jpg")
        size = f"{self.SCENE_WIDTH}:{self.SCENE_HEIGHT}"
        cmd = [
            self.ffmpeg_path,
            '-protocol_whitelist', 'file',
            '-i', input_path,
            '-y',
            '-vf', f"fps=1/{interval},scale={size}:force_original_aspect_ratio=decrease:force_divisible_by=2,{self._color_filter(input_path)},pad={size}:(ow-iw)/2:(oh-ih)/2,tile={self.SCENE_COLUMNS}x{rows}",
            '-frames:v', '1',
            '-q:v', '5',
            scene_path
        ]
        result = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=self.SCENE_TIMEOUT)
        if result.returncode != 0:
            log.warning("generate failed", scene_path=scene_path, returncode=result.returncode)

    def remux_mp4(self, playlist_path: str, mp4_path: str) -> None:
        """変換した HLS を、エンコードし直さずに1つの MP4 にまとめる"""

        cmd = [
            self.ffmpeg_path,
            '-protocol_whitelist', 'file',
            '-i', playlist_path,
            '-y',
            '-c', 'copy',
            '-bsf:a', 'aac_adtstoasc',
            '-movflags', '+faststart',
            mp4_path
        ]
        result = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, timeout=self.MP4_TIMEOUT)
        if result.returncode != 0:
            raise ValueError(f"MP4 remux failed: {playlist_path} {result.stderr.decode(errors='replace')[-500:]}")

    def create_master_playlist(self, input_path: str, base_name: str, resolutions: list[str], output_dir: str) -> None:
        """マスタープレイリスト生成"""

        master_path = os.path.join(output_dir, f"{base_name}_master.m3u8")
        content = "#EXTM3U\n#EXT-X-VERSION:3\n\n"

        is_portrait = self._is_portrait(input_path)
        for res in resolutions:
            if res not in self.PROFILES:
                continue

            profile = self.PROFILES[res]
            width, height = self._box(profile, is_portrait)
            video_bandwidth = int(profile.max_bitrate.rstrip('k')) * 1000
            audio_bandwidth = int(profile.audio_bitrate.rstrip('k')) * 1000
            total_bandwidth = video_bandwidth + audio_bandwidth

            content += (
                f'#EXT-X-STREAM-INF:BANDWIDTH={total_bandwidth},'
                f'RESOLUTION={width}x{height}\n'
                f'{base_name}_{res}.m3u8\n\n'
            )

        with open(master_path, 'w', encoding='utf-8') as f:
            f.write(content)

    def transcode(self, input_path: str, output_dir: str, resolutions: list[str]) -> dict:
        """指定した解像度を HLS に変換する同期のインターフェース"""
        return asyncio.run(self.convert_async(input_path, output_dir, resolutions))
