import { useTranslation } from 'react-i18next'
import { postPaymentProductCheckout } from 'api/internal/payment'
import { ProductOut } from 'api/schema/payment'
import { ProductStatus } from 'utils/constants/enum'
import { formatPrice } from 'utils/functions/price'
import { usePayment } from 'components/hooks/usePayment'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import LoginRequired from 'components/widgets/Status/LoginRequired'
import style from './Paywall.module.scss'

interface Props {
  title: string
  label?: string
  notice: string
  product: ProductOut
  isSaleClosed?: boolean
}

export default function Paywall(props: Props): React.JSX.Element {
  const { title, label, notice, product, isSaleClosed = false } = props

  const { t, i18n } = useTranslation()
  const { user } = useUser()
  const { loading, handlePayment } = usePayment()

  const handlePurchase = () => handlePayment((locale) => postPaymentProductCheckout({ productUlid: product.ulid, locale }))

  return (
    <section className={style.paywall}>
      <p className={style.paywall_title}>{title}</p>
      {label && <p className={style.paywall_label}>{label}</p>}
      <p className={style.paywall_price}>{formatPrice(product.price.amount, product.price.currency, i18n.language)}</p>
      {isSaleClosed || product.status === ProductStatus.Stopped ? (
        <p className={style.paywall_label}>{t('media.saleClosed')}</p>
      ) : user.isActive ? (
        <Button name={t('action.purchase')} color="purple" loading={loading} onClick={handlePurchase} />
      ) : (
        <LoginRequired />
      )}
      <p className={style.paywall_notice}>{notice}</p>
    </section>
  )
}
