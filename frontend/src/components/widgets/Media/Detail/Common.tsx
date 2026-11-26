import { Channel } from 'types/internal/channel'
import { Comment } from 'types/internal/comment'
import { Hashtag, MediaSeries, MediaUser, Video, Audio, Blog, Comic, Picture } from 'types/internal/media/output'
import { MediaPath } from 'utils/constants/enum'
import style from './Common.module.scss'
import MediaDetailLeft from './Left'
import MediaDetailRight from './Right'

interface Props {
  media: {
    ulid: string
    title: string
    content: string
    read: number
    like: number
    publishAt: Date
    comments: Comment[]
    hashtags: Hashtag[]
    channel: Channel
    mediaUser: MediaUser
    mediaPath: MediaPath
  }
  list: Video[] | Audio[] | Blog[] | Comic[] | Picture[]
  series: MediaSeries<Video | Audio | Blog | Comic | Picture>
}

export default function MediaDetailCommon(props: Props): React.JSX.Element {
  const { media, list, series } = props

  return (
    <div className={style.media_detail}>
      <MediaDetailLeft key={media.ulid} media={media} />
      <MediaDetailRight list={list} series={series} mediaPath={media.mediaPath} ulid={media.ulid} userUlid={media.channel.ownerUlid} channel={media.channel} />
    </div>
  )
}
