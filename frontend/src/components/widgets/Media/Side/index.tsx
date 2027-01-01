import { MediaOut } from 'api/schema/media/common'
import Link from 'components/parts/Link'
import CardMediaContentBase from 'components/widgets/Card/Media/Content/Base'
import CardMediaLabels from 'components/widgets/Card/Media/Labels'
import CardRow from 'components/widgets/Card/Row'
import CardThumbnail from 'components/widgets/Card/Thumbnail'
import style from './Side.module.scss'

interface Props {
  href: string
  src: string
  media: MediaOut
  thumbnail?: React.ReactNode
}

export default function MediaSide(props: Props): React.JSX.Element {
  const { href, src, media, thumbnail } = props

  if (thumbnail) {
    return (
      <section>
        <CardRow thumbnail={thumbnail}>
          <Link href={href} className={style.info_link}>
            <CardMediaContentBase media={media} isSide />
          </Link>
        </CardRow>
      </section>
    )
  }

  const image = (
    <div className={style.thumbnail_box}>
      <CardThumbnail image={src} />
      <CardMediaLabels isLimited={media.isLimited} publishedAt={media.publishedAt} />
    </div>
  )

  return (
    <section>
      <Link href={href} className={style.link}>
        <CardRow thumbnail={image}>
          <CardMediaContentBase media={media} isSide />
        </CardRow>
      </Link>
    </section>
  )
}
