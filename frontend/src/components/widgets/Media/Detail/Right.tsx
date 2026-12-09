import { VideoOut, AudioOut, BlogOut, ComicOut, PictureOut } from 'api/schema/media'
import { MediaSeriesOut } from 'api/schema/media/common'
import { MediaPath } from 'utils/constants/enum'
import VStack from 'components/parts/Stack/Vertical'
import Advertise from 'components/widgets/Advertise'
import style from './Common.module.scss'
import MediaDetailSeries from '../Series'
import MediaSide from '../Side'

type MediaItem = VideoOut | AudioOut | BlogOut | ComicOut | PictureOut

const isAudioMedia = (media: MediaItem): media is AudioOut => 'audio' in media

interface Props {
  ulid: string
  list: VideoOut[] | AudioOut[] | BlogOut[] | ComicOut[] | PictureOut[]
  series: MediaSeriesOut<MediaItem>
  mediaPath: MediaPath
  userUlid: string
  channel: {
    ulid: string
    name: string
  }
}

export default function MediaDetailRight(props: Props): React.JSX.Element {
  const { ulid, list, series, mediaPath, userUlid, channel } = props

  return (
    <div className={style.media_detail_right}>
      <Advertise
        userUlid={userUlid}
        channelName={channel.name}
        isLarge
        isVideoOnly={mediaPath === MediaPath.Video}
        isAutoPlay={mediaPath !== MediaPath.Video}
        className={style.advertise}
      />
      <MediaDetailSeries series={series} mediaPath={mediaPath} ulid={ulid} userUlid={userUlid} channelUlid={channel.ulid} className={style.series} />
      <VStack gap="4" className={style.list}>
        {list.map((media) => (
          <MediaSide
            key={media.ulid}
            href={`/media/${mediaPath}/${media.ulid}`}
            src={isAudioMedia(media) ? media.thumbnail || media.channel.avatar : media.thumbnail}
            media={media}
            isSquare={isAudioMedia(media)}
          />
        ))}
      </VStack>
    </div>
  )
}
