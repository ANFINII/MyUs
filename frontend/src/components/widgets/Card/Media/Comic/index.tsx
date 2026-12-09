import { ComicOut } from 'api/schema/media'
import { MediaType } from 'utils/constants/enum'
import ImageCard from '../Image'

interface Props {
  item: ComicOut
}

export default function ComicCard(props: Props): React.JSX.Element {
  const { item } = props
  const { ulid, thumbnail } = item

  return <ImageCard mediaType={MediaType.Comic} href={`/media/comic/${ulid}`} thumbnail={thumbnail} media={item} />
}
