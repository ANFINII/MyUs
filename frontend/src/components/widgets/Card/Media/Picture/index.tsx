import { PictureOut } from 'api/schema/media'
import ImageCard from '../Image'

interface Props {
  item: PictureOut
}

export default function PictureCard(props: Props): React.JSX.Element {
  const { item } = props
  const { ulid, image } = item

  return <ImageCard href={`/media/picture/${ulid}`} image={image} media={item} />
}
