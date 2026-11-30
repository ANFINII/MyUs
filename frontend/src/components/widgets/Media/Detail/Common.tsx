import { Channel } from 'types/internal/channel'
import { Comment } from 'types/internal/comment'
import { Hashtag } from 'types/internal/hashtag'
import { MediaSeries, MediaUser, VideoOut, AudioOut, BlogOut, ComicOut, PictureOut } from 'types/internal/media/output'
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
    comments: Comment[]
    hashtags: Hashtag[]
    channel: Channel
    mediaUser: MediaUser
    mediaPath: MediaPath
  }
  list: VideoOut[] | AudioOut[] | BlogOut[] | ComicOut[] | PictureOut[]
  series: MediaSeries<VideoOut | AudioOut | BlogOut | ComicOut | PictureOut>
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
