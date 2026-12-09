import { ChatOut } from 'api/schema/media'
import { MediaType } from 'utils/constants/enum'
import ImageCard from '../Image'

interface Props {
  item: ChatOut
}

export default function ChatCard(props: Props): React.JSX.Element {
  const { item } = props
  const { ulid, thumbnail } = item

  return <ImageCard mediaType={MediaType.Chat} href={`/media/chat/${ulid}`} thumbnail={thumbnail} media={item} />
}
