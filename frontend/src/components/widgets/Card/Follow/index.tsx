import { useTranslation } from 'react-i18next'
import { FollowUserOut } from 'api/schema/user/follow'
import ProfileCard from 'components/widgets/Card/Profile'

interface Props {
  item: FollowUserOut
}

export default function FollowCard(props: Props): React.JSX.Element {
  const { item } = props
  const { ulid, avatar, nickname, bio, followerCount, followeeCount } = item

  const { t } = useTranslation()

  const counts = [t('count.followers', { count: followerCount }), t('count.followees', { count: followeeCount })]

  return <ProfileCard href={`/userpage/${ulid}`} avatar={avatar} name={nickname} counts={counts} description={bio} />
}
