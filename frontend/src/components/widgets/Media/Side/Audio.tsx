import { Audio } from 'types/internal/media/output'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import HStack from 'components/parts/Stack/Horizontal'
import CardMediaContentBase from 'components/widgets/Card/Media/Content/Base'
import style from './Side.module.scss'

interface Props {
  href: string
  item: Audio
}

export default function MediaSideAudio(props: Props): React.JSX.Element {
  const { href, item } = props
  const { image, channel } = item

  return (
    <section>
      <Link href={href} className={style.link}>
        <HStack gap="6" align="stretch">
          <div className={style.thumbnail_box}>
            <ExImage src={image || channel.avatar} width="108" height="108" className={style.square} />
          </div>
          <div className={style.info}>
            <CardMediaContentBase media={item} isSide />
          </div>
        </HStack>
      </Link>
    </section>
  )
}
