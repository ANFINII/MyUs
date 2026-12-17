import { useTranslation } from 'react-i18next'
import { ChannelOut } from 'api/schema/channel'
import { formatPrice } from 'utils/functions/price'
import { useMembership } from 'components/hooks/useMembership'
import ExImage from 'components/parts/ExImage'
import MembershipButton from 'components/widgets/MembershipButton'
import MembershipIntro from 'components/widgets/MembershipIntro'
import style from './MembershipBanner.module.scss'

interface Props {
  channel: ChannelOut
  isSelf: boolean
}

export default function MembershipBanner(props: Props): React.JSX.Element {
  const { channel, isSelf } = props

  const { t, i18n } = useTranslation()
  const { data } = useMembership(channel.ulid)

  if (data?.price === undefined) return <></>

  return (
    <section className={style.banner}>
      <div className={style.main}>
        <ExImage src={channel.avatar} title={channel.name} className={style.avatar} />
        <div className={style.body}>
          <h3 className={style.title}>{t('membership.bannerTitle', { name: channel.name })}</h3>
          {data.description !== '' && <MembershipIntro text={data.description} className={style.intro} />}
        </div>
      </div>
      <div className={style.side}>
        <p className={style.price}>
          {formatPrice(data.price.amount, data.price.currency, i18n.language)}
          <span className={style.unit}>{t('membership.perMonth')}</span>
        </p>
        <MembershipButton channelUlid={channel.ulid} isSelf={isSelf} />
      </div>
    </section>
  )
}
