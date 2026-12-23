import { BlogOut, ChatOut, ComicOut, AudioOut, PictureOut, VideoOut } from 'api/schema/media'
import { MediaSeriesOut } from 'api/schema/media/common'
import { MediaPath } from 'utils/constants/enum'
import { mediaTypeMap } from 'utils/constants/map'
import Advertise from 'components/widgets/Advertise'
import MediaDetailSeries from 'components/widgets/Media/Series'

type MediaItem = VideoOut | AudioOut | BlogOut | ComicOut | PictureOut | ChatOut

interface Props {
  mediaPath: MediaPath
  ulid: string
  userUlid: string
  channelUlid: string
  series: MediaSeriesOut<MediaItem>
  isVideoOnly?: boolean
  isAutoPlay?: boolean
  advertiseClassName?: string
  seriesClassName?: string
}

export default function MediaAside(props: Props): React.JSX.Element {
  const { mediaPath, ulid, userUlid, channelUlid, series, isVideoOnly, isAutoPlay, advertiseClassName, seriesClassName } = props

  return (
    <>
      <Advertise mediaType={mediaTypeMap[mediaPath]} mediaUlid={ulid} userUlid={userUlid} isVideoOnly={isVideoOnly} isAutoPlay={isAutoPlay} className={advertiseClassName} />
      <MediaDetailSeries series={series} mediaPath={mediaPath} ulid={ulid} userUlid={userUlid} channelUlid={channelUlid} className={seriesClassName} />
    </>
  )
}
