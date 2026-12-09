import { PictureOut } from 'api/schema/media'
import { MediaType } from 'utils/constants/enum'
import ImageCard from '../Image'

interface Props {
  item: PictureOut
}

export default function PictureCard(props: Props): React.JSX.Element {
  const { item } = props
  const { ulid, thumbnail } = item

  return <ImageCard mediaType={MediaType.Picture} href={`/media/picture/${ulid}`} thumbnail={thumbnail} media={item} />
}
