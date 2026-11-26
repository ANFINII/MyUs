import { Media } from 'types/internal/media/output'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import HStack from 'components/parts/Stack/Horizontal'
import CardMediaContentBase from 'components/widgets/Card/Media/Content/Base'
import style from './Side.module.scss'

interface Props {
  href: string
  src: string
  media: Media
}

export default function MediaSideImage(props: Props): React.JSX.Element {
  const { href, src, media } = props

  return (
    <section>
      <Link href={href} className={style.link}>
        <HStack gap="6" align="stretch">
          <ExImage src={src} width="192" height="108" className={style.thumbnail} />
          <div className={style.info}>
            <CardMediaContentBase media={media} isSide />
          </div>
        </HStack>
      </Link>
    </section>
  )
}
