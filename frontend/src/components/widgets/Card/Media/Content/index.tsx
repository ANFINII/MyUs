import { Media } from 'types/internal/media/output'
import AvatarLink from 'components/parts/Avatar/Link'
import Link from 'components/parts/Link'
import HStack from 'components/parts/Stack/Horizontal'
import CardMediaContentBase from './Base'
import style from './Content.module.scss'

interface Props {
  href: string
  media: Media
}

export default function CardMediaContent(props: Props): React.JSX.Element {
  const { href, media } = props
  const { channel } = media
  const { avatar, ownerUlid, name } = channel

  return (
    <HStack gap="10" align="start" className={style.content}>
      <AvatarLink src={avatar} ulid={ownerUlid} title={name} className={style.avatar} />
      <Link href={href} className={style.main}>
        <CardMediaContentBase media={media} />
      </Link>
    </HStack>
  )
}
