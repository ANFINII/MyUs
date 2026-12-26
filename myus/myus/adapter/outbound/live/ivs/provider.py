import json
from typing import Any
import boto3
from django.conf import settings
from myus.domain.live.provider.data import LiveChannelData, LiveRecordingData, LiveStreamSizeData, LiveStreamData
from myus.domain.live.provider.interface import LiveProviderInterface
from myus.utils.common.result import FatalError, Result


class IvsProvider(LiveProviderInterface):
    def client(self) -> Any:
        return boto3.client("ivs", region_name=settings.LIVE_REGION)

    def s3_client(self) -> Any:
        return boto3.client("s3", region_name=settings.LIVE_REGION)

    @Result.shield_exception()
    def create_channel(self, name: str) -> Result[LiveChannelData, FatalError]:
        ret = self.client().create_channel(
            name=name,
            type="BASIC",
            latencyMode="LOW",
            authorized=True,
            recordingConfigurationArn=settings.IVS_RECORDING_CONFIGURATION_ARN,
        )
        channel = ret["channel"]
        return Result.ok(LiveChannelData(arn=channel["arn"], ingest_endpoint=channel["ingestEndpoint"], playback_url=channel["playbackUrl"]))

    @Result.shield_exception()
    def get_channel_name(self, channel_arn: str) -> Result[str, FatalError]:
        return Result.ok(self.client().get_channel(arn=channel_arn)["channel"]["name"])

    @Result.shield_exception()
    def delete_channel(self, channel_arn: str) -> Result[None, FatalError]:
        client = self.client()
        try:
            client.delete_channel(arn=channel_arn)
        except client.exceptions.ResourceNotFoundException:
            return Result.ok(None)
        return Result.ok(None)

    @Result.shield_exception()
    def get_stream_key(self, channel_arn: str) -> Result[str, FatalError]:
        client = self.client()
        keys = client.list_stream_keys(channelArn=channel_arn)["streamKeys"]
        if len(keys) == 0:
            return Result.ok("")
        return Result.ok(client.get_stream_key(arn=keys[0]["arn"])["streamKey"]["value"])

    @Result.shield_exception()
    def create_stream_key(self, channel_arn: str) -> Result[None, FatalError]:
        client = self.client()
        self.delete_stream_keys(client, channel_arn)
        client.create_stream_key(channelArn=channel_arn)
        return Result.ok(None)

    def delete_stream_keys(self, client: Any, channel_arn: str) -> None:
        for key in client.list_stream_keys(channelArn=channel_arn)["streamKeys"]:
            client.delete_stream_key(arn=key["arn"])

    @Result.shield_exception()
    def get_streams(self) -> Result[list[LiveStreamData], FatalError]:
        pages = self.client().get_paginator("list_streams").paginate()
        return Result.ok([LiveStreamData(
            channel_arn=stream["channelArn"],
            stream_id=stream["streamId"],
            viewer_count=max(stream.get("viewerCount", 0), 0),
        ) for page in pages for stream in page["streams"] if stream["state"] == "LIVE"])

    @Result.shield_exception()
    def get_stream_size(self, channel_arn: str) -> Result[LiveStreamSizeData | None, FatalError]:
        client = self.client()
        try:
            session = client.get_stream_session(channelArn=channel_arn)["streamSession"]
        except client.exceptions.ResourceNotFoundException:
            return Result.ok(None)

        video = session.get("ingestConfiguration", {}).get("video")
        if video is None:
            return Result.ok(None)
        return Result.ok(LiveStreamSizeData(width=video["videoWidth"], height=video["videoHeight"]))

    @Result.shield_exception()
    def stop_stream(self, channel_arn: str) -> Result[None, FatalError]:
        client = self.client()
        self.delete_stream_keys(client, channel_arn)
        try:
            client.stop_stream(channelArn=channel_arn)
        except (client.exceptions.ChannelNotBroadcasting, client.exceptions.ResourceNotFoundException):
            return Result.ok(None)
        return Result.ok(None)

    @Result.shield_exception()
    def get_recording(self, channel_arn: str) -> Result[LiveRecordingData | None, FatalError]:
        _, _, _, _, account, resource = channel_arn.split(":")
        prefix = f"ivs/v1/{account}/{resource.split('/')[-1]}/"
        client = self.s3_client()
        pages = client.get_paginator("list_objects_v2").paginate(Bucket=settings.IVS_RECORDING_BUCKET_NAME, Prefix=prefix)
        keys = [obj["Key"] for page in pages for obj in page.get("Contents", [])]

        started = [k for k in keys if k.endswith("/events/recording-started.json")]
        ended = [k for k in keys if k.endswith("/events/recording-ended.json")]
        failed = [k for k in keys if k.endswith("/events/recording-failed.json")]
        if len(ended) == 0 or len(started) > len(ended) + len(failed):
            return Result.ok(None)

        events = {k: json.loads(client.get_object(Bucket=settings.IVS_RECORDING_BUCKET_NAME, Key=k)["Body"].read()) for k in ended}
        key = max(events, key=lambda k: events[k]["media"]["hls"]["duration_ms"])
        hls = events[key]["media"]["hls"]
        rendition = hls["renditions"][0]
        directory = f"{key.removesuffix('events/recording-ended.json')}{hls['path']}/{rendition['path']}"
        return Result.ok(LiveRecordingData(directory=directory, playlist=rendition["playlist"]))

    @Result.shield_exception()
    def get_recording_file(self, path: str) -> Result[bytes, FatalError]:
        body: bytes = self.s3_client().get_object(Bucket=settings.IVS_RECORDING_BUCKET_NAME, Key=path)["Body"].read()
        return Result.ok(body)
