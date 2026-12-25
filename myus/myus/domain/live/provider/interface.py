from abc import ABC, abstractmethod
from myus.utils.common.result import FatalError, Result
from .data import LiveChannelData, LiveRecordingData, LiveStreamSizeData, LiveStreamData


class LiveProviderInterface(ABC):
    @abstractmethod
    def create_channel(self, name: str) -> Result[LiveChannelData, FatalError]:
        ...

    @abstractmethod
    def get_channel_name(self, channel_arn: str) -> Result[str, FatalError]:
        ...

    @abstractmethod
    def delete_channel(self, channel_arn: str) -> Result[None, FatalError]:
        ...

    @abstractmethod
    def get_stream_key(self, channel_arn: str) -> Result[str, FatalError]:
        ...

    @abstractmethod
    def create_stream_key(self, channel_arn: str) -> Result[None, FatalError]:
        ...

    @abstractmethod
    def get_streams(self) -> Result[list[LiveStreamData], FatalError]:
        ...

    @abstractmethod
    def get_stream_size(self, channel_arn: str) -> Result[LiveStreamSizeData | None, FatalError]:
        ...

    @abstractmethod
    def stop_stream(self, channel_arn: str) -> Result[None, FatalError]:
        ...

    @abstractmethod
    def get_recording(self, channel_arn: str) -> Result[LiveRecordingData | None, FatalError]:
        ...

    @abstractmethod
    def get_recording_file(self, path: str) -> Result[bytes, FatalError]:
        ...
