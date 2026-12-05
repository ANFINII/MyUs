import { PictureOut } from 'api/schema/media/media'
import { MediaType } from 'utils/constants/enum'
import ImageCard from '../Image'

interface Props {
  item: PictureOut
}

export default function PictureCard(props: Props): React.JSX.Element {
  const { item } = props
  const { ulid, image } = item

  return <ImageCard mediaType={MediaType.Picture} href={`/media/picture/${ulid}`} image={image} media={item} />
}
