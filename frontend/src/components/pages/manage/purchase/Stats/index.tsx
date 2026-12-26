import { useTranslation } from 'react-i18next'
import { PaymentAdvertiseShareOut } from 'api/schema/payment'
import { Currency } from 'utils/constants/enum'
import { formatPrice, SaleWorkItem } from 'utils/functions/price'
import style from './Stats.module.scss'

interface Props {
  sales?: SaleWorkItem[]
  shares?: PaymentAdvertiseShareOut[]
}

export default function ManagePurchaseStats(props: Props): React.JSX.Element {
  const { sales, shares } = props

  const { t, i18n } = useTranslation()

  const currency = sales?.[0]?.currency ?? Currency.Jpy
  const price = (amount: number): string => formatPrice(amount, currency, i18n.language)
  const total = (values: number[]): number => values.reduce((sum, value) => sum + value, 0)

  const items = [
    ...(sales
      ? [
          { label: t('manage.table.totalPrice'), value: price(total(sales.map((s) => s.amount))) },
          { label: t('manage.table.fee'), value: price(total(sales.map((s) => s.fee))) },
          { label: t('manage.table.earning'), value: price(total(sales.map((s) => s.earning))) },
          { label: t('manage.table.saleCount'), value: total(sales.map((s) => s.count)).toLocaleString(i18n.language) },
        ]
      : []),
    ...(shares
      ? [
          { label: t('manage.adShare.current'), value: price(total(shares.filter((s) => s.isEstimated).map((s) => s.amount))) },
          { label: t('manage.adShare.transferred'), value: price(total(shares.filter((s) => s.transferredAt).map((s) => s.transferAmount))) },
        ]
      : []),
  ]

  return (
    <dl className={style.stats}>
      {items.map((item) => (
        <div key={item.label} className={style.stat}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
