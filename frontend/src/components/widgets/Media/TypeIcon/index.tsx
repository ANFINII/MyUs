import { MediaType } from 'utils/constants/enum'
import { assertUnexpected } from 'utils/functions/common'
import IconAudio from 'components/parts/Icon/Audio'
import IconBlog from 'components/parts/Icon/Blog'
import IconChat from 'components/parts/Icon/Chat'
import IconComic from 'components/parts/Icon/Comic'
import IconPicture from 'components/parts/Icon/Picture'
import IconVideo from 'components/parts/Icon/Video'

interface Props {
  mediaType: MediaType
  size: string
}

export default function MediaTypeIcon(props: Props): React.JSX.Element {
  const { mediaType, size } = props

  switch (mediaType) {
    case MediaType.Video:
      return <IconVideo size={size} />
    case MediaType.Audio:
      return <IconAudio size={size} />
    case MediaType.Blog:
      return <IconBlog size={size} />
    case MediaType.Comic:
      return <IconComic size={size} />
    case MediaType.Picture:
      return <IconPicture size={size} />
    case MediaType.Chat:
      return <IconChat size={size} />
    default:
      return assertUnexpected(mediaType)
  }
}
