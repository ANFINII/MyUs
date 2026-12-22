import { useTranslation } from 'react-i18next'
import { PurchaseKind } from 'types/internal/payment'
import { postPaymentProductCheckout } from 'api/internal/payment'
import { ChannelOut } from 'api/schema/channel'
import { ProductOut } from 'api/schema/payment'
import { ProductStatus } from 'utils/constants/enum'
import { usePayment } from 'components/hooks/usePayment'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import PurchaseWall from 'components/widgets/PurchaseWall'
import style from './Paywall.module.scss'

interface Props {
  kind: PurchaseKind
  title: string
  labels?: string[]
  channel: ChannelOut
  product: ProductOut
  isSaleClosed?: boolean
}

export default function Paywall(props: Props): React.JSX.Element {
  const { kind, title, labels, channel, product, isSaleClosed = false } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { loading, handlePayment } = usePayment()

  const isClosed = isSaleClosed || product.status === ProductStatus.Stopped

  const handleLogin = () => router.push('/account/login')
  const handlePurchase = () => handlePayment((locale) => postPaymentProductCheckout({ productUlid: product.ulid, locale }))

  const button = user.isActive ? (
    <Button name={t('action.purchase')} color="purple" loading={loading} onClick={handlePurchase} />
  ) : (
    <Button name={t('status.login')} color="blue" onClick={handleLogin} />
  )

  return (
    <div className={style.paywall}>
      <PurchaseWall kind={kind} title={title} labels={labels} channel={channel} price={product.price} isClosed={isClosed} button={button} />
    </div>
  )
}
