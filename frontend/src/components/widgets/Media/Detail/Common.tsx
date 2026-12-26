import { ChannelOut } from 'api/schema/channel'
import { VideoOut, AudioOut, BlogOut, ComicOut, PictureOut } from 'api/schema/media'
import { MediaSeriesOut } from 'api/schema/media/common'
import { CommentOut } from 'api/schema/media/interaction/comment'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { HashtagOut } from 'api/schema/media/metadata/hashtag'
import { MediaUserOut } from 'api/schema/user'
import { MediaPath } from 'utils/constants/enum'
import MediaDetailLeft from './Left'
import MediaDetailRight from './Right'
import style from './Common.module.scss'

interface Props {
  isTheater?: boolean
  liveUlid?: string
  media: {
    ulid: string
    title: string
    content: string
    viewCount: number
    likeCount: number
    isLimited: boolean
    publishedAt: Date
    createdAt: Date
    comments: CommentOut[]
    hashtags: HashtagOut[]
    channel: ChannelOut
    category: CategoryOut
    mediaUser: MediaUserOut
    mediaPath: MediaPath
  }
  list: VideoOut[] | AudioOut[] | BlogOut[] | ComicOut[] | PictureOut[]
  series: MediaSeriesOut<VideoOut | AudioOut | BlogOut | ComicOut | PictureOut>
}

export default function MediaDetailCommon(props: Props): React.JSX.Element {
  const { isTheater = false, liveUlid, media, list, series } = props

  return (
    <div className={style.media_detail}>
      <MediaDetailLeft key={media.ulid} isTheater={isTheater} liveUlid={liveUlid} media={media} />
      <MediaDetailRight ulid={media.ulid} list={list} series={series} mediaPath={media.mediaPath} userUlid={media.channel.owner.ulid} channel={media.channel} />
    </div>
  )
}
