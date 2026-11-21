import { Chat } from 'types/internal/media/output'
import AvatarLink from 'components/parts/Avatar/Link'
import Link from 'components/parts/Link'
import HStack from 'components/parts/Stack/Horizontal'
import CardChatMediaContentBase from './Base'
import style from '../Content.module.scss'

interface Props {
  href: string
  media: Chat
}

export default function CardChatMediaContent(props: Props): React.JSX.Element {
  const { href, media } = props
  const { channel } = media
  const { avatar, ownerUlid, name } = channel

  return (
    <HStack gap="10" align="start" className={style.content}>
      <AvatarLink src={avatar} ulid={ownerUlid} title={name} className={style.avatar} />
      <Link href={href} className={style.main}>
        <CardChatMediaContentBase media={media} />
      </Link>
    </HStack>
  )
}
