import { MediaOut } from 'api/schema/media/common'
import { MediaType } from 'utils/constants/enum'
import { useImpression } from 'components/hooks/useImpression'
import AvatarLink from 'components/parts/Avatar/Link'
import Link from 'components/parts/Link'
import HStack from 'components/parts/Stack/Horizontal'
import CardMediaContentBase from './Base'
import style from './Content.module.scss'

interface Props {
  mediaType: MediaType
  href: string
  media: MediaOut
}

export default function CardMediaContent(props: Props): React.JSX.Element {
  const { mediaType, href, media } = props
  const { ulid, channel } = media
  const { avatar, name, owner } = channel

  const impressionRef = useImpression(mediaType, ulid)

  return (
    <HStack gap="6" align="start" ref={impressionRef} className={style.content}>
      <AvatarLink src={avatar} ulid={owner.ulid} title={name} className={style.avatar} />
      <Link href={href} className={style.main}>
        <CardMediaContentBase media={media} />
      </Link>
    </HStack>
  )
}
