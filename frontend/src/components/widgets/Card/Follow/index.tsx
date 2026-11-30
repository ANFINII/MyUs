import { useTranslation } from 'react-i18next'
import { FollowUserOut } from 'types/internal/follow'
import ProfileCard from 'components/widgets/Card/Profile'

interface Props {
  item: FollowUserOut
}

export default function FollowCard(props: Props): React.JSX.Element {
  const { item } = props
  const { avatar, ulid, nickname, bio, followerCount, followeeCount } = item

  const { t } = useTranslation()

  const counts = [t('count.followers', { count: followerCount }), t('count.followees', { count: followeeCount })]

  return <ProfileCard href={`/userpage/${ulid}`} avatar={avatar} name={nickname} counts={counts} description={bio} />
}
