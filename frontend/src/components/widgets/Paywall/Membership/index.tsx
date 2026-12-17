import { useTranslation } from 'react-i18next'
import { MediaPath } from 'utils/constants/enum'
import { formatPrice } from 'utils/functions/price'
import { useMembership } from 'components/hooks/useMembership'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import LoginRequired from 'components/widgets/Status/LoginRequired'
import style from '../Paywall.module.scss'

interface Props {
  mediaPath: MediaPath
  channelUlid: string
}

export default function PaywallMembership(props: Props): React.JSX.Element {
  const { mediaPath, channelUlid } = props

  const { t, i18n } = useTranslation()
  const { user } = useUser()
  const { data, loading, handleJoin } = useMembership(channelUlid)

  const price = data?.price
  const isOpen = price !== undefined && !data?.isClosed
  const title = mediaPath === MediaPath.Chat ? t('membership.chatWallTitle') : t('membership.wallTitle')

  return (
    <section className={style.paywall}>
      <p className={style.paywall_title}>{title}</p>
      {price && (
        <p className={style.paywall_price}>
          {formatPrice(price.amount, price.currency, i18n.language)}
          <span className={style.paywall_unit}>{t('membership.perMonth')}</span>
        </p>
      )}
      {!isOpen ? (
        <p className={style.paywall_label}>{t('membership.closed')}</p>
      ) : user.isActive ? (
        <Button color="gold" name={t('membership.join')} loading={loading} onClick={handleJoin} />
      ) : (
        <LoginRequired />
      )}
      <p className={style.paywall_notice}>{t('membership.notice')}</p>
    </section>
  )
}
