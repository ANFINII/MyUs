import { MediaHome } from 'types/internal/media/output'
import CardIndexList from 'components/widgets/Card/IndexList'
import AudioCard from 'components/widgets/Card/Media/Audio'
import BlogCard from 'components/widgets/Card/Media/Blog'
import ChatCard from 'components/widgets/Card/Media/Chat'
import ComicCard from 'components/widgets/Card/Media/Comic'
import PictureCard from 'components/widgets/Card/Media/Picture'
import VideoCard from 'components/widgets/Card/Media/Video'

interface Props {
  media: MediaHome
}

export default function MediaIndexList(props: Props): React.JSX.Element {
  const { media } = props
  const { videos, audios, blogs, comics, pictures, chats } = media

  return (
    <>
      {videos.length > 0 && (
        <CardIndexList title="Video">
          {videos.map((item) => (
            <VideoCard key={item.ulid} item={item} />
          ))}
        </CardIndexList>
      )}

      {audios.length > 0 && (
        <CardIndexList title="Audio">
          {audios.map((item) => (
            <AudioCard key={item.ulid} item={item} items={audios} />
          ))}
        </CardIndexList>
      )}

      {blogs.length > 0 && (
        <CardIndexList title="Blog">
          {blogs.map((item) => (
            <BlogCard key={item.ulid} item={item} />
          ))}
        </CardIndexList>
      )}

      {comics.length > 0 && (
        <CardIndexList title="Comic">
          {comics.map((item) => (
            <ComicCard key={item.ulid} item={item} />
          ))}
        </CardIndexList>
      )}

      {pictures.length > 0 && (
        <CardIndexList title="Picture">
          {pictures.map((item) => (
            <PictureCard key={item.ulid} item={item} />
          ))}
        </CardIndexList>
      )}

      {chats.length > 0 && (
        <CardIndexList title="Chat">
          {chats.map((item) => (
            <ChatCard key={item.ulid} item={item} />
          ))}
        </CardIndexList>
      )}
    </>
  )
}
