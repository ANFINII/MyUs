import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postPaymentProductCheckout } from 'api/internal/payment'
import { ProductOut } from 'api/schema/payment'
import { FetchError, ProductStatus } from 'utils/constants/enum'
import { toLocale } from 'utils/functions/convert'
import { formatPrice } from 'utils/functions/price'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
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

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()

  const handlePurchase = async () => {
    handleLoading(true)
    const locale = toLocale(router.locale)
    const ret = await postPaymentProductCheckout({ productUlid: product.ulid, locale })
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push(ret.value.url)
  }

  return (
    <section className={style.paywall}>
      <p className={style.paywall_title}>{title}</p>
      {label && <p className={style.paywall_label}>{label}</p>}
      <p className={style.paywall_price}>{formatPrice(product.price.amount, product.price.currency, i18n.language)}</p>
      {isSaleClosed || product.status === ProductStatus.Stopped ? (
        <p className={style.paywall_label}>{t('media.saleClosed')}</p>
      ) : user.isActive ? (
        <Button color="purple" name={t('action.purchase')} loading={loading} onClick={handlePurchase} />
      ) : (
        <LoginRequired />
      )}
      <p className={style.paywall_notice}>{notice}</p>
    </section>
  )
}
