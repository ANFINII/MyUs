import { VideoOut, AudioOut, BlogOut, ComicOut, PictureOut } from 'api/schema/media'
import { MediaSeriesOut } from 'api/schema/media/common'
import { MediaPath } from 'utils/constants/enum'
import VStack from 'components/parts/Stack/Vertical'
import AudioSide from 'components/widgets/Card/Media/Audio/Side'
import VideoSide from 'components/widgets/Card/Media/Video/Side'
import MediaAside from 'components/widgets/Media/Aside'
import style from './Common.module.scss'
import MediaSide from '../Side'

type MediaItem = VideoOut | AudioOut | BlogOut | ComicOut | PictureOut

const isAudioMedia = (media: MediaItem): media is AudioOut => 'audio' in media
const isVideoMedia = (media: MediaItem): media is VideoOut => 'convert' in media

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
      <MediaAside
        mediaPath={mediaPath}
        ulid={ulid}
        userUlid={userUlid}
        channelUlid={channel.ulid}
        series={series}
        isVideoOnly={mediaPath === MediaPath.Video}
        isAutoPlay={mediaPath !== MediaPath.Video}
        advertiseClassName={style.advertise}
        seriesClassName={style.series}
      />
      <VStack gap="4" className={style.list}>
        {list.map((media) => {
          if (isAudioMedia(media)) return <AudioSide key={media.ulid} item={media} items={list.filter(isAudioMedia)} />
          if (isVideoMedia(media)) return <VideoSide key={media.ulid} item={media} />
          return <MediaSide key={media.ulid} href={`/media/${mediaPath}/${media.ulid}`} src={media.thumbnail} media={media} />
        })}
      </VStack>
    </div>
  )
}
