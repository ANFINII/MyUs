from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class LiveChannelData:
    arn: str
    ingest_endpoint: str
    playback_url: str


@dataclass(frozen=True, slots=True)
class LiveStreamData:
    channel_arn: str
    stream_id: str
    viewer_count: int


@dataclass(frozen=True, slots=True)
class LiveStreamSizeData:
    width: int
    height: int


@dataclass(frozen=True, slots=True)
class LiveRecordingData:
    directory: str
    playlist: str
