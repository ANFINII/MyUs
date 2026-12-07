import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { putChannelArchive } from 'api/internal/channel'
import { ChannelOut } from 'api/schema/channel'
import { PaymentMembershipOut } from 'api/schema/payment'
import { FetchError } from 'utils/constants/enum'
import { toDate } from 'utils/functions/datetime'
import { formatPrice } from 'utils/functions/price'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Avatar from 'components/parts/Avatar'
import Button from 'components/parts/Button'
import { Column } from 'components/parts/DataTable'
import IconChevront from 'components/parts/Icon/Chevront'
import Link from 'components/parts/Link'
import SelectionBar from 'components/widgets/SelectionBar'
import ManageHeader from '../_container/Header'
import ManageTable from '../_container/Table'
import style from '../Media.module.scss'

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
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())

  const rows: ChannelRow[] = channels.map((channel, index) => ({ channel, membership: memberships[index] }))

  const handleEdit = (ulid: string) => router.push(`/manage/channel/${ulid}`)
  const handleCreate = () => router.push('/manage/channel/create')

  const handleArchive = async (isArchived: boolean): Promise<boolean> => {
    const ulids = channels.filter((c) => selectedKeys.has(c.ulid) && !c.isDefault && !!c.archivedAt !== isArchived).map((c) => c.ulid)
    if (ulids.length === 0) return true

    handleLoading(true)
    const rets = await Promise.all(ulids.map((ulid) => putChannelArchive(ulid, { isArchived })))
    handleLoading(false)
    const ret = rets.find((r) => r.isErr())
    if (ret?.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return false
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.channels })
    setSelectedKeys(new Set())
    handleToast(t(isArchived ? 'manage.channel.archived' : 'manage.channel.unarchived'), false)
    return true
  }

  const selectedChannels = channels.filter((c) => selectedKeys.has(c.ulid))
  const hasPublic = selectedChannels.some((c) => !c.archivedAt)
  const hasArchived = selectedChannels.some((c) => !!c.archivedAt)

  const handleDeleteSubmit = () => handleArchive(true)
  const handleUnarchive = () => handleArchive(false)

  const columns: Column<ChannelRow>[] = [
    {
      key: 'avatar',
      header: t('manage.channel.avatar'),
      className: style.narrow,
      cell: (r) => <Avatar src={r.channel.avatar} title={r.channel.name} size="32" />,
    },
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
      key: 'description',
      header: t('setting.channelCreate.description'),
      className: style.content,
      cell: (r) => r.channel.description,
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
      key: 'detail',
      header: t('manage.table.detail'),
      align: 'center',
      className: style.narrow,
      cellClass: style.detail,
      cell: (r) => (
        <Link href={`/userpage/${r.channel.owner.ulid}?channel=${r.channel.ulid}`} className={style.detail_link}>
          <IconChevront width="14" height="14" type="right" />
        </Link>
      ),
    },
    {
      key: 'isDefault',
      header: t('manage.channel.default'),
      align: 'center',
      sortable: true,
      sortValue: (r) => (r.channel.isDefault ? 0 : 1),
      className: style.narrow,
      cell: (r) => (r.channel.isDefault ? '✓' : ''),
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
      key: 'createdAt',
      header: t('manage.table.createdAt'),
      sortable: true,
      sortValue: (r) => toDate(r.channel.createdAt).getTime(),
      className: style.datetime,
      cell: (r) => formatDatetime(r.channel.createdAt),
    },
  ]

  const button = (
    <ManageHeader>
      <Button color="green" size="s" name={t('manage.button.new')} onClick={handleCreate} />
    </ManageHeader>
  )

  return (
    <Main title="Channel" type="table" isFooter={false} button={button}>
      <ManageTable table={{ datas: rows, columns, rowKey: (r) => r.channel.ulid }} selection={{ keys: selectedKeys, canSelect: (r) => !r.channel.isDefault, onChange: setSelectedKeys }} />
      <SelectionBar
        count={selectedKeys.size}
        loading={loading}
        deleteName={t('manage.channel.archive')}
        onClear={() => setSelectedKeys(new Set())}
        onDelete={hasPublic ? handleDeleteSubmit : undefined}
      >
        {hasArchived && <Button color="white" size="s" name={t('manage.channel.unarchive')} loading={loading} onClick={handleUnarchive} />}
      </SelectionBar>
    </Main>
  )
}
