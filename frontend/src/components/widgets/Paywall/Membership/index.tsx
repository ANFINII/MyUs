import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { formatPrice } from 'utils/functions/price'
import { useMembership } from 'components/hooks/useMembership'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import MembershipIntro from 'components/widgets/MembershipIntro'
import LoginRequired from 'components/widgets/Status/LoginRequired'
import style from '../Paywall.module.scss'

interface Props {
  channelUlid: string
  channelName: string
  className?: string
}

export default function PaywallMembership(props: Props): React.JSX.Element {
  const { channelUlid, channelName, className } = props

  const { t, i18n } = useTranslation()
  const { user } = useUser()
  const { data, isLoading, loading, handleJoin } = useMembership(channelUlid)

  const price = data?.price
  const isOpen = price !== undefined && !data?.isClosed

  return (
    <section className={cx(style.paywall, className)}>
      <p className={style.paywall_title}>{t('membership.wallTitle')}</p>
      {isLoading && (
        <>
          <span className={style.skeleton_price} />
          <span className={style.skeleton_button} />
        </>
      )}
      {price && (
        <p className={style.paywall_price}>
          {formatPrice(price.amount, price.currency, i18n.language)}
          <span className={style.paywall_unit}>{t('membership.perMonth')}</span>
        </p>
      )}
      {!isLoading && !!data?.description && <MembershipIntro text={data.description} />}
      {!isLoading &&
        (!isOpen ? (
          <p className={style.paywall_label}>{t('membership.closed')}</p>
        ) : user.isActive ? (
          <Button color="gold" name={t('membership.join')} loading={loading} onClick={handleJoin} />
        ) : (
          <LoginRequired />
        ))}
      <p className={style.paywall_notice}>{t('membership.notice', { name: channelName })}</p>
    </section>
  )
}
