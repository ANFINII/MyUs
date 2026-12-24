import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Currency } from 'utils/constants/enum'
import { priceAmount, priceText } from 'utils/functions/price'
import Input from 'components/parts/Input'

interface Props {
  price: number
  currency: Currency
  onChange: (price: number) => void
}

export default function PriceInput(props: Props): React.JSX.Element {
  const { price, currency, onChange } = props

  const { t } = useTranslation()
  const [text, setText] = useState<string>(priceText(price, currency))

  const handlePrice = (e: ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value)
    onChange(priceAmount(e.target.value, currency))
  }

  return <Input label={t('manage.form.price', { currency })} value={text} type="number" name="price" onChange={handlePrice} />
}
