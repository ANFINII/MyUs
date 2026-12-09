import { BlogOut, ChatOut, ComicOut, AudioOut, PictureOut, VideoOut } from 'api/schema/media'
import { MediaSeriesOut } from 'api/schema/media/common'
import { MediaPath } from 'utils/constants/enum'
import Advertise from 'components/widgets/Advertise'
import MediaDetailSeries from 'components/widgets/Media/Series'

type MediaItem = VideoOut | AudioOut | BlogOut | ComicOut | PictureOut | ChatOut

interface Props {
  mediaPath: MediaPath
  ulid: string
  userUlid: string
  channel: {
    ulid: string
    name: string
  }
  series: MediaSeriesOut<MediaItem>
  isVideoOnly?: boolean
  isAutoPlay?: boolean
  advertiseClassName?: string
  seriesClassName?: string
}

export default function MediaAside(props: Props): React.JSX.Element {
  const { mediaPath, ulid, userUlid, channel, series, isVideoOnly, isAutoPlay, advertiseClassName, seriesClassName } = props

  return (
    <>
      <Advertise userUlid={userUlid} channelName={channel.name} isVideoOnly={isVideoOnly} isAutoPlay={isAutoPlay} className={advertiseClassName} />
      <MediaDetailSeries series={series} mediaPath={mediaPath} ulid={ulid} userUlid={userUlid} channelUlid={channel.ulid} className={seriesClassName} />
    </>
  )
}
