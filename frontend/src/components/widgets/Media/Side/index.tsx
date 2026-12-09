import { MediaOut } from 'api/schema/media/common'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import CardMediaContentBase from 'components/widgets/Card/Media/Content/Base'
import CardRow from 'components/widgets/Card/Row'
import CardThumbnail from 'components/widgets/Card/Thumbnail'
import style from './Side.module.scss'

interface Props {
  href: string
  src: string
  media: MediaOut
  isSquare?: boolean
}

export default function MediaSide(props: Props): React.JSX.Element {
  const { href, src, media, isSquare = false } = props

  return (
    <section>
      <Link href={href} className={style.link}>
        <CardRow
          thumbnail={
            isSquare ? (
              <div className={style.thumbnail_box}>
                <ExImage src={src} width="108" height="108" className={style.square} />
              </div>
            ) : (
              <CardThumbnail image={src} />
            )
          }
        >
          <CardMediaContentBase media={media} isSide />
        </CardRow>
      </Link>
    </section>
  )
}
