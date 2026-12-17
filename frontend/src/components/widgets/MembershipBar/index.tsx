import { useTranslation } from 'react-i18next'
import { ChannelOut } from 'api/schema/channel'
import { useMembership } from 'components/hooks/useMembership'
import MembershipButton from 'components/widgets/MembershipButton'
import style from './MembershipBar.module.scss'

interface Props {
  channel: ChannelOut
  count: number
}

export default function MembershipBar(props: Props): React.JSX.Element {
  const { channel, count } = props

  const { t } = useTranslation()
  const { data } = useMembership(channel.ulid)

  if (count === 0 || data?.price === undefined || data.isMember) return <></>

  return (
    <div className={style.bar}>
      <span>{t('membership.bar', { name: channel.name, count })}</span>
      <MembershipButton channelUlid={channel.ulid} isSelf={false} />
    </div>
  )
}
