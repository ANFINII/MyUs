import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { getPaymentSellerSales } from 'api/internal/payment'
import { FetchError } from 'utils/constants/enum'
import { datetimeLocal, nowDate } from 'utils/functions/datetime'
import { downloadCsv } from 'utils/functions/file'
import { amountText } from 'utils/functions/price'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import Select from 'components/parts/Input/Select'
import style from './SalesCsv.module.scss'

const SALES_START_YEAR = 2026

export default function SalesCsv(): React.JSX.Element {
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [year, setYear] = useState<string>(String(nowDate.year))

  const yearOptions = Array.from({ length: nowDate.year - SALES_START_YEAR + 1 }, (_, i) => String(nowDate.year - i)).map((y) => ({ label: t('manage.salesCsv.year', { year: y }), value: y }))

  const handleYear = (e: ChangeEvent<HTMLSelectElement>) => setYear(e.target.value)

  const handleDownload = async () => {
    setIsLoading(true)
    const ret = await getPaymentSellerSales(Number(year))
    setIsLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Get), true)
      return
    }
    const sales = ret.value
    if (sales.length === 0) {
      handleToast('manage.salesCsv.empty', false)
      return
    }

    const header = [
      t('manage.salesCsv.occurredAt'),
      t('manage.salesCsv.entryType'),
      t('manage.salesCsv.paymentType'),
      t('manage.salesCsv.amount'),
      t('manage.salesCsv.fee'),
      t('manage.salesCsv.earning'),
      t('manage.salesCsv.currency'),
    ]

    const rows = sales.map((s) => [
      datetimeLocal(s.occurredAt).replace('T', ' '),
      t(s.entryType === 'Sale' ? 'manage.salesCsv.sale' : 'manage.salesCsv.refund'),
      t(s.paymentType === 'Subscription' ? 'manage.salesCsv.subscription' : 'manage.salesCsv.oneTime'),
      amountText(s.amount, s.currency),
      amountText(s.fee, s.currency),
      amountText(s.earning, s.currency),
      s.currency,
    ])

    downloadCsv(`myus-sales-${year}.csv`, [header, ...rows])
  }

  return (
    <div className={style.sales}>
      <Select value={year} options={yearOptions} size="s" onChange={handleYear} />
      <Button color="blue" size="s" name={t('manage.salesCsv.download')} loading={isLoading} onClick={handleDownload} />
    </div>
  )
}
