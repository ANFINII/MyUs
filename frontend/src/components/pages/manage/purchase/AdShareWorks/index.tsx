import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { paymentAdShareWorksQuery } from 'lib/query/options'
import { PaymentAdvertiseShareOut, PaymentAdvertiseShareWorkOut } from 'api/schema/payment'
import { Currency } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { formatPrice } from 'utils/functions/price'
import { Column } from 'components/parts/DataTable'
import Select from 'components/parts/Input/Select'
import DataListTable from 'components/widgets/DataListTable'
import table from 'components/widgets/DataListTable/DataListTable.module.scss'
import TextLink from 'components/widgets/TextLink'
import style from './AdShareWorks.module.scss'

interface Props {
  shares: PaymentAdvertiseShareOut[]
  formatMonth: (month: string) => string
}

export default function AdShareWorks(props: Props): React.JSX.Element {
  const { shares, formatMonth } = props

  const { t, i18n } = useTranslation()
  const [month, setMonth] = useState<string>(shares[0]?.month ?? '')
  const { data: works = [] } = useQuery({ ...paymentAdShareWorksQuery(month), enabled: month !== '' })

  const monthOptions = shares.map((s) => ({ label: formatMonth(s.month), value: s.month }))

  const handleMonth = (e: ChangeEvent<HTMLSelectElement>) => setMonth(e.target.value)

  const columns: Column<PaymentAdvertiseShareWorkOut>[] = [
    {
      key: 'title',
      header: t('manage.table.title'),
      className: table.title,
      cell: (p) => (p.ulid === '' ? t('manage.adShare.deleted') : <TextLink href={`/media/${mediaPathMap[p.mediaType]}/${p.ulid}`}>{p.title}</TextLink>),
    },
    { key: 'mediaType', header: t('manage.table.type'), className: table.normal, cell: (p) => p.mediaType },
    { key: 'channel', header: t('manage.table.channel'), className: table.normal, cell: (p) => p.channel.name },
    {
      key: 'playCount',
      header: t('manage.advertise.play'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.playCount,
      className: table.normal,
      cellClass: table.number,
      cell: (p) => p.playCount.toLocaleString(i18n.language),
    },
    {
      key: 'clickCount',
      header: t('manage.advertise.click'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.clickCount,
      className: table.normal,
      cellClass: table.number,
      cell: (p) => p.clickCount.toLocaleString(i18n.language),
    },
    {
      key: 'amount',
      header: t('manage.adShare.amount'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.amount,
      className: table.normal,
      cellClass: table.number,
      cell: (p) => formatPrice(p.amount, Currency.Jpy, i18n.language),
    },
  ]

  if (shares.length === 0) return <></>

  return (
    <section className={style.works}>
      <div className={style.head}>
        <h2 className={style.title}>{t('manage.adShare.works')}</h2>
        <Select value={month} size="s" options={monthOptions} onChange={handleMonth} />
      </div>
      <DataListTable table={{ datas: works, columns, rowKey: (p) => String(works.indexOf(p)) }} />
      <p className={style.note}>{t('manage.adShare.worksNote')}</p>
    </section>
  )
}
