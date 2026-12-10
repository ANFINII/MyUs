import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Currency } from 'utils/constants/enum'
import { priceAmount, priceText } from 'utils/functions/price'
import Input from 'components/parts/Input'
import ToggleField from 'components/parts/Input/ToggleField'
import PlanHint from 'components/widgets/PlanHint'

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
  const [text, setText] = useState<string>(priceText(price, currency))

  const isSellable = isAvailable && isEnabled

  const handlePrice = (e: ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value)
    onPrice(priceAmount(e.target.value, currency))
  }

  return (
    <>
      <ToggleField label={t('manage.form.sale')} isActive={isSale} disable={!isSellable} onClick={isSellable ? onSale : undefined} />
      {!isSellable && <PlanHint text={isAvailable ? t('manage.form.saleSellerHint') : t('manage.form.salePlanHint')} />}
      {isSale && (
        <>
          <Input label={t('manage.form.price', { currency })} type="number" name="price" value={text} onChange={handlePrice} />
          {onStop && <ToggleField label={t('manage.form.saleStop')} isActive={isStopped} onClick={onStop} />}
          {onStop && <span>{t('manage.form.saleStopHint')}</span>}
          {children}
        </>
      )}
    </>
  )
}
