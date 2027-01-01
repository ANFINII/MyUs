import { MediaOut } from 'api/schema/media/common'
import { MediaType } from 'utils/constants/enum'
import Card from 'components/parts/Card'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import style from './Image.module.scss'
import CardMediaContent from '../Content'
import CardMediaLabels from '../Labels'

interface Props {
  mediaType: MediaType
  href: string
  thumbnail: string
  media: MediaOut
  badge?: string
}

export default function ImageCard(props: Props): React.JSX.Element {
  const { mediaType, href, thumbnail, media, badge } = props

  return (
    <Card className={style.card}>
      <div className={style.thumbnail_box}>
        <Link href={href}>
          <ExImage src={thumbnail} width="312" height="176" className={style.thumbnail} />
        </Link>
        <CardMediaLabels isLimited={media.isLimited} publishedAt={media.publishedAt} badge={badge} />
      </div>
      <CardMediaContent mediaType={mediaType} href={href} media={media} />
    </Card>
  )
}
