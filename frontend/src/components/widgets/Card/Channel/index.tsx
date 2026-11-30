import { useTranslation } from 'react-i18next'
import { ChannelOut } from 'types/internal/channel'
import ProfileCard from 'components/widgets/Card/Profile'

interface Props {
  item: ChannelOut
}

export default function ChannelCard(props: Props): React.JSX.Element {
  const { item } = props
  const { ulid, owner, avatar, name, description, subscriberCount } = item

  const { t } = useTranslation()

  return <ProfileCard href={`/userpage/${owner.ulid}?channel=${ulid}`} avatar={avatar} name={name} counts={[t('count.subscriberCount', { count: subscriberCount })]} description={description} />
}
