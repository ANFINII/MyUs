import { ChannelOut } from 'api/schema/channel'
import { VideoOut, AudioOut, BlogOut, ComicOut, PictureOut } from 'api/schema/media'
import { MediaSeriesOut } from 'api/schema/media/common'
import { CommentOut } from 'api/schema/media/interaction/comment'
import { HashtagOut } from 'api/schema/media/metadata/hashtag'
import { MediaUserOut } from 'api/schema/user'
import { MediaPath } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import MediaDetailLeft from './Left'
import MediaDetailRight from './Right'
import style from './Common.module.scss'

interface Props {
  media: {
    ulid: string
    title: string
    content: string
    viewCount: number
    likeCount: number
    publishedAt: Date
    createdAt: Date
    comments: CommentOut[]
    hashtags: HashtagOut[]
    channel: ChannelOut
    mediaUser: MediaUserOut
    mediaPath: MediaPath
  }
  list: VideoOut[] | AudioOut[] | BlogOut[] | ComicOut[] | PictureOut[]
  series: MediaSeriesOut<VideoOut | AudioOut | BlogOut | ComicOut | PictureOut>
  main?: React.ReactNode
  isTheater?: boolean
}

export default function MediaDetailCommon(props: Props): React.JSX.Element {
  const { media, list, series, main, isTheater } = props

  return (
    <div className={cx(style.media_detail, !!main && style.with_main, isTheater && style.theater)}>
      {main}
      <MediaDetailLeft key={media.ulid} media={media} />
      <MediaDetailRight ulid={media.ulid} list={list} series={series} mediaPath={media.mediaPath} userUlid={media.channel.owner.ulid} channel={media.channel} />
    </div>
  )
}
