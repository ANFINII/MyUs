import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { paymentMembershipQuery } from 'lib/query/options'
import { postPaymentCheckoutMembership } from 'api/internal/payment'
import { FetchError } from 'utils/constants/enum'
import { toLocale } from 'utils/functions/convert'
import { formatPrice } from 'utils/functions/price'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import LoginRequired from 'components/widgets/Status/LoginRequired'
import style from '../Paywall.module.scss'

interface Props {
  title?: string
  channelUlid: string
}

export default function PaywallMembership(props: Props): React.JSX.Element {
  const { title, channelUlid } = props

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const membership = useQuery(paymentMembershipQuery(channelUlid))

  const price = membership.data?.price
  const isOpen = price !== undefined && !membership.data?.isClosed

  const handleJoin = async () => {
    handleLoading(true)
    const locale = toLocale(router.locale)
    const ret = await postPaymentCheckoutMembership({ channelUlid, locale })
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push(ret.value.url)
  }

  return (
    <section className={style.paywall}>
      <p className={style.paywall_title}>{title ?? t('membership.wallTitle')}</p>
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
