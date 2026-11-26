import { MediaSeries, Video, Audio, Blog, Comic, Picture } from 'types/internal/media/output'
import { MediaPath } from 'utils/constants/enum'
import VStack from 'components/parts/Stack/Vertical'
import Advertise from 'components/widgets/Advertise'
import style from './Common.module.scss'
import MediaDetailSeries from '../Series'
import MediaSideAudio from '../Side/Audio'
import MediaSideImage from '../Side/Image'

type MediaItem = Video | Audio | Blog | Comic | Picture

const isAudioMedia = (media: MediaItem): media is Audio => 'audio' in media

interface Props {
  ulid: string
  list: Video[] | Audio[] | Blog[] | Comic[] | Picture[]
  series: MediaSeries<MediaItem>
  mediaPath: MediaPath
  userUlid: string
  channelUlid: string
  channelName: string
}

export default function MediaDetailRight(props: Props): React.JSX.Element {
  const { ulid, list, series, mediaPath, userUlid, channelUlid, channelName } = props

  return (
    <div className={style.media_detail_right}>
      <Advertise userUlid={userUlid} channelName={channelName} isLarge isVideoOnly={mediaPath === MediaPath.Video} isAutoPlay={mediaPath !== MediaPath.Video} className={style.advertise} />
      <MediaDetailSeries series={series} ulid={ulid} mediaPath={mediaPath} userUlid={userUlid} channelUlid={channelUlid} className={style.series} />
      <VStack gap="4" className={style.list}>
        {list.map((media) =>
          isAudioMedia(media) ? (
            <MediaSideAudio key={media.ulid} href={`/media/${mediaPath}/${media.ulid}`} item={media} />
          ) : (
            <MediaSideImage key={media.ulid} href={`/media/${mediaPath}/${media.ulid}`} src={media.image} media={media} />
          ),
        )}
      </VStack>
    </div>
  )
}
