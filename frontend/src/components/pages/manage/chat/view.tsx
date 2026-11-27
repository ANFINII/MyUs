import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { Channel } from 'types/internal/channel'
import { Chat, ChatList } from 'types/internal/media/output'
import { deleteManageChats } from 'api/internal/manage/delete'
import { FetchError } from 'utils/constants/enum'
import { toDate } from 'utils/functions/datetime'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { usePagination } from 'components/hooks/usePagination'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import { Column } from 'components/parts/DataTable'
import IconArrow from 'components/parts/Icon/Arrow'
import Toggle from 'components/parts/Input/Toggle'
import Link from 'components/parts/Link'
import style from '../Media.module.scss'
import ManageHeader from '../_container/Header'
import ManageTable from '../_container/Table'

interface Props {
  channels: Channel[]
  data: ChatList
  page: number
}

export default function ManageChats(props: Props): React.JSX.Element {
  const { channels, data, page } = props
  const { items, total } = data

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { formatDate, formatDatetime } = useDatetime()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { currentPage, totalPages, handlePage } = usePagination(total, page)
  const [isModal, setIsModal] = useState<boolean>(false)
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())

  const handleModal = () => setIsModal(!isModal)
  const handleEdit = (chat: Chat) => router.push(`/manage/chat/${chat.ulid}`)

  const handleCreate = () => router.push('/manage/chat/create')
  const handleChannel = (e: ChangeEvent<HTMLSelectElement>) => {
    router.push({ pathname: router.pathname, query: { ...router.query, channel: e.target.value, page: 1 } })
  }

  const handleDeleteSubmit = async () => {
    const ulids = Array.from(selectedKeys)
    if (ulids.length === 0) return

    handleLoading(true)
    const ret = await deleteManageChats(ulids)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Delete), true)
      return
    }
    setSelectedKeys(new Set())
    handleModal()
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageChatAll })
  }

  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const channelUlid = String(router.query.channel ?? '') || channels[0]!.ulid

  const columns: Column<Chat>[] = [
    {
      key: 'title',
      header: t('manage.table.title'),
      sortable: true,
      sortValue: (c) => c.title,
      className: style.title,
      cell: (c) => (
        <a className={style.title_link} onClick={() => handleEdit(c)}>
          {c.title}
        </a>
      ),
    },
    {
      key: 'content',
      header: t('manage.table.content'),
      className: style.content,
      cell: (c) => c.content,
    },
    {
      key: 'threadCount',
      header: t('manage.table.thread'),
      align: 'right',
      sortable: true,
      sortValue: (c) => c.threadCount,
      className: style.normal,
      cellClass: style.number,
      cell: (c) => c.threadCount,
    },
    {
      key: 'joinedCount',
      header: t('manage.table.joined'),
      align: 'right',
      sortable: true,
      sortValue: (c) => c.joinedCount,
      className: style.normal,
      cellClass: style.number,
      cell: (c) => c.joinedCount,
    },
    {
      key: 'likeCount',
      header: t('manage.table.like'),
      align: 'right',
      sortable: true,
      sortValue: (c) => c.likeCount,
      className: style.normal,
      cellClass: style.number,
      cell: (c) => c.likeCount,
    },
    {
      key: 'detail',
      header: t('manage.table.detail'),
      align: 'center',
      className: style.narrow,
      cellClass: style.detail,
      cell: (c) => (
        <Link href={`/media/chat/${c.ulid}`} className={style.detail_link}>
          <IconArrow size="16" type="external" />
        </Link>
      ),
    },
    {
      key: 'isPublished',
      header: t('manage.table.publish'),
      align: 'center',
      sortable: true,
      sortValue: (c) => (c.isPublished ? 1 : 0),
      className: style.narrow,
      cellClass: style.publish,
      cell: (c) => (
        <div className={style.publish_inner}>
          <Toggle isActive={c.isPublished} disable />
        </div>
      ),
    },
    {
      key: 'endsOn',
      header: t('manage.table.deadline'),
      sortable: true,
      sortValue: (c) => (c.endsOn ? toDate(c.endsOn).getTime() : Infinity),
      className: style.datetime,
      cell: (c) => (c.endsOn ? formatDate(c.endsOn) : '-'),
    },
    {
      key: 'publishedAt',
      header: t('manage.table.publishedAt'),
      sortable: true,
      sortValue: (c) => toDate(c.publishedAt).getTime(),
      className: style.datetime,
      cell: (c) => formatDatetime(c.publishedAt),
    },
  ]

  const button = (
    <ManageHeader count={selectedKeys.size} ulid={channelUlid} options={channelOptions} onModal={handleModal} onChange={handleChannel}>
      <Button color="green" size="s" name={t('manage.button.new')} onClick={handleCreate} />
    </ManageHeader>
  )

  return (
    <Main title="Chat" type="table" isFooter={false} button={button}>
      <ManageTable
        table={{ datas: items, columns, rowKey: (c) => c.ulid }}
        selection={{ keys: selectedKeys, onChange: setSelectedKeys }}
        pagination={{ current: currentPage, total: totalPages, onChange: handlePage }}
        deletion={{ open: isModal, loading, onClose: handleModal, onAction: handleDeleteSubmit }}
      />
    </Main>
  )
}
