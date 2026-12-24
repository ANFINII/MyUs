import { useTranslation } from 'react-i18next'
import { Currency } from 'utils/constants/enum'
import ToggleField from 'components/parts/Input/ToggleField'
import PlanHint from 'components/widgets/PlanHint'
import PriceInput from './PriceInput'

interface Props {
  isSale: boolean
  isStopped?: boolean
  price: number
  currency: Currency
  isAvailable: boolean
  isEnabled: boolean
  children?: React.ReactNode
  onSale: () => void
  onPrice: (price: number) => void
  onStop?: () => void
}

export default function SaleInput(props: Props): React.JSX.Element {
  const { isSale, isStopped = false, price, currency, isAvailable, isEnabled, children, onSale, onPrice, onStop } = props

  const { t } = useTranslation()

  const isSellable = isAvailable && isEnabled

  return (
    <>
      <ToggleField label={t('manage.form.sale')} isActive={isSale} disable={!isSellable} onClick={isSellable ? onSale : undefined} />
      {!isAvailable && <PlanHint text={t('manage.form.salePlanHint')} />}
      {isAvailable && !isEnabled && <PlanHint text={t('manage.form.saleSellerHint')} href="/setting/mypage" linkText={t('manage.form.limitedSetting')} />}
      {isSale && (
        <>
          <PriceInput price={price} currency={currency} onChange={onPrice} />
          {onStop && <ToggleField label={t('manage.form.saleStop')} isActive={isStopped} onClick={onStop} />}
          {onStop && <span>{t('manage.form.saleStopHint')}</span>}
          {children}
        </>
      )}
    </>
  )
}
