import { ChannelOut } from 'types/internal/channel'
import { CommentOut } from 'types/internal/comment'
import { HashtagOut } from 'types/internal/hashtag'
import { MediaSeriesOut, VideoOut, AudioOut, BlogOut, ComicOut, PictureOut } from 'types/internal/media/output'
import { MediaUserOut } from 'types/internal/user'
import { MediaPath } from 'utils/constants/enum'
import style from './Common.module.scss'
import MediaDetailLeft from './Left'
import MediaDetailRight from './Right'

interface Props {
  media: {
    ulid: string
    title: string
    content: string
    viewCount: number
    likeCount: number
    publishedAt: Date
    comments: CommentOut[]
    hashtags: HashtagOut[]
    channel: ChannelOut
    mediaUser: MediaUserOut
    mediaPath: MediaPath
  }
  list: VideoOut[] | AudioOut[] | BlogOut[] | ComicOut[] | PictureOut[]
  series: MediaSeriesOut<VideoOut | AudioOut | BlogOut | ComicOut | PictureOut>
}

export default function MediaDetailCommon(props: Props): React.JSX.Element {
  const { media, list, series } = props

  return (
    <div className={style.media_detail}>
      <MediaDetailLeft key={media.ulid} media={media} />
      <MediaDetailRight ulid={media.ulid} list={list} series={series} mediaPath={media.mediaPath} userUlid={media.channel.owner.ulid} channel={media.channel} />
    </div>
  )
}
