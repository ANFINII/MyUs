import { MediaHome } from 'types/internal/media/output'
import Divide from 'components/parts/Divide'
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

  const isVideo = videos.length > 0
  const isAudio = audios.length > 0
  const isBlog = blogs.length > 0
  const isComic = comics.length > 0
  const isPicture = pictures.length > 0
  const isChat = chats.length > 0

  return (
    <>
      {isVideo && (
        <CardIndexList title="Video">
          {videos.map((item) => (
            <VideoCard key={item.ulid} item={item} />
          ))}
        </CardIndexList>
      )}

      {isAudio && (
        <>
          {isVideo && <Divide />}
          <CardIndexList title="Audio">
            {audios.map((item) => (
              <AudioCard key={item.ulid} item={item} items={audios} />
            ))}
          </CardIndexList>
        </>
      )}

      {isBlog && (
        <>
          {(isVideo || isAudio) && <Divide />}
          <CardIndexList title="Blog">
            {blogs.map((item) => (
              <BlogCard key={item.ulid} item={item} />
            ))}
          </CardIndexList>
        </>
      )}

      {isComic && (
        <>
          {(isVideo || isAudio || isBlog) && <Divide />}
          <CardIndexList title="Comic">
            {comics.map((item) => (
              <ComicCard key={item.ulid} item={item} />
            ))}
          </CardIndexList>
        </>
      )}

      {isPicture && (
        <>
          {(isVideo || isAudio || isBlog || isComic) && <Divide />}
          <CardIndexList title="Picture">
            {pictures.map((item) => (
              <PictureCard key={item.ulid} item={item} />
            ))}
          </CardIndexList>
        </>
      )}

      {isChat && (
        <>
          {(isVideo || isAudio || isBlog || isComic || isPicture) && <Divide />}
          <CardIndexList title="Chat">
            {chats.map((item) => (
              <ChatCard key={item.ulid} item={item} />
            ))}
          </CardIndexList>
        </>
      )}
    </>
  )
}
