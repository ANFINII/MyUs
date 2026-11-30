import { useTranslation } from 'react-i18next'
import { queryKeys } from 'lib/query/keys'
import { ChannelOut } from 'types/internal/channel'
import { ChatOut, ChatListOut } from 'types/internal/media/output'
import { deleteManageChats } from 'api/internal/manage/delete'
import { toDate } from 'utils/functions/datetime'
import { useDatetime } from 'components/hooks/useDatetime'
import { Column } from 'components/parts/DataTable'
import style from '../Media.module.scss'
import ManageMediaList from '../_container/MediaList'

interface Props {
  channels: ChannelOut[]
  data: ChatListOut
  page: number
}

export default function ManageChats(props: Props): React.JSX.Element {
  const { channels, data, page } = props

  const { t } = useTranslation()
  const { formatDate } = useDatetime()

  const thread: Column<ChatOut> = {
    key: 'threadCount',
    header: t('manage.table.thread'),
    align: 'right',
    sortable: true,
    sortValue: (c) => c.threadCount,
    className: style.normal,
    cellClass: style.number,
    cell: (c) => c.threadCount,
  }

  const joined: Column<ChatOut> = {
    key: 'joinedCount',
    header: t('manage.table.joined'),
    align: 'right',
    sortable: true,
    sortValue: (c) => c.joinedCount,
    className: style.normal,
    cellClass: style.number,
    cell: (c) => c.joinedCount,
  }

  const endsOn: Column<ChatOut> = {
    key: 'endsOn',
    header: t('manage.table.deadline'),
    sortable: true,
    sortValue: (c) => (c.endsOn ? toDate(c.endsOn).getTime() : Infinity),
    className: style.datetime,
    cell: (c) => (c.endsOn ? formatDate(c.endsOn) : '-'),
  }

  return (
    <ManageMediaList
      title="Chat"
      path="chat"
      channels={channels}
      data={data}
      page={page}
      queryKey={queryKeys.manageChatAll}
      columns={(c) => [c.title, c.content, thread, joined, c.like, c.detail, c.publish, endsOn, c.publishedAt]}
      onDelete={deleteManageChats}
    />
  )
}
