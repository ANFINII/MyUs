import { useTranslation } from 'react-i18next'
import { ChannelOut } from 'api/schema/channel'
import { PaymentMembershipOut } from 'api/schema/payment'
import { formatPrice } from 'utils/functions/price'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import DataTable, { Column } from 'components/parts/DataTable'
import IconArrow from 'components/parts/Icon/Arrow'
import Link from 'components/parts/Link'
import style from '../Media.module.scss'
import tableStyle from '../_container/Table/Table.module.scss'

interface Props {
  channels: ChannelOut[]
  memberships: PaymentMembershipOut[]
}

interface ChannelRow {
  channel: ChannelOut
  membership?: PaymentMembershipOut
}

export default function ManageChannelList(props: Props): React.JSX.Element {
  const { channels, memberships } = props

  const router = useRouter()
  const { t, i18n } = useTranslation()

  const rows: ChannelRow[] = channels.map((channel, index) => ({ channel, membership: memberships[index] }))

  const handleEdit = (ulid: string) => router.push(`/manage/channel/${ulid}`)
  const handleCreate = () => router.push('/manage/channel/create')

  const columns: Column<ChannelRow>[] = [
    {
      key: 'name',
      header: t('setting.channelCreate.name'),
      sortable: true,
      sortValue: (r) => r.channel.name,
      className: style.title,
      cell: (r) => (
        <a className={style.title_link} onClick={() => handleEdit(r.channel.ulid)}>
          {r.channel.name}
        </a>
      ),
    },
    {
      key: 'status',
      header: t('manage.channel.status'),
      sortable: true,
      sortValue: (r) => (r.channel.archivedAt ? 1 : 0),
      className: style.normal,
      cell: (r) => (r.channel.archivedAt ? t('manage.channel.archivedStatus') : t('manage.channel.publicStatus')),
    },
    {
      key: 'subscriberCount',
      header: t('manage.channel.subscribers'),
      align: 'right',
      sortable: true,
      sortValue: (r) => r.channel.subscriberCount,
      className: style.normal,
      cellClass: style.number,
      cell: (r) => r.channel.subscriberCount,
    },
    {
      key: 'membership',
      header: t('setting.mypage.membership'),
      className: style.normal,
      cell: (r) => {
        const price = r.membership?.price
        return price ? t('setting.mypage.membershipPrice', { price: formatPrice(price.amount, price.currency, i18n.language) }) : t('setting.mypage.membershipNone')
      },
    },
    {
      key: 'detail',
      header: t('manage.table.detail'),
      align: 'center',
      className: style.narrow,
      cellClass: style.detail,
      cell: (r) => (
        <Link href={`/userpage/${r.channel.owner.ulid}`} className={style.detail_link}>
          <IconArrow size="16" type="external" />
        </Link>
      ),
    },
  ]

  const button = <Button color="green" size="s" name={t('manage.button.new')} onClick={handleCreate} />

  return (
    <Main title="Channel" type="table" isFooter={false} button={button}>
      <div className={tableStyle.manage}>
        <DataTable datas={rows} columns={columns} rowKey={(r) => r.channel.ulid} />
      </div>
    </Main>
  )
}
