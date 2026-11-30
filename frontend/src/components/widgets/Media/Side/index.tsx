import { MediaOut } from 'types/internal/media/output'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import HStack from 'components/parts/Stack/Horizontal'
import CardMediaContentBase from 'components/widgets/Card/Media/Content/Base'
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
        <HStack gap="6" align="stretch">
          {isSquare ? (
            <div className={style.thumbnail_box}>
              <ExImage src={src} width="108" height="108" className={style.square} />
            </div>
          ) : (
            <ExImage src={src} width="192" height="108" className={style.thumbnail} />
          )}
          <div className={style.info}>
            <CardMediaContentBase media={media} isSide />
          </div>
        </HStack>
      </Link>
    </section>
  )
}
