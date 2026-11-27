import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { Channel } from 'types/internal/channel'
import { Audio, AudioList } from 'types/internal/media/output'
import { deleteManageAudios } from 'api/internal/manage/delete'
import { EncodeStatus, FetchError } from 'utils/constants/enum'
import { toDate } from 'utils/functions/datetime'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { usePagination } from 'components/hooks/usePagination'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import IconArrow from 'components/parts/Icon/Arrow'
import Toggle from 'components/parts/Input/Toggle'
import Link from 'components/parts/Link'
import style from '../Media.module.scss'
import ManageEncodeStatus from '../_container/EncodeStatus'
import ManageHeader from '../_container/Header'
import ManageTable from '../_container/Table'

interface Props {
  channels: Channel[]
  data: AudioList
  page: number
}

export default function ManageAudios(props: Props): React.JSX.Element {
  const { channels, data, page } = props
  const { items, total } = data

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { currentPage, totalPages, handlePage } = usePagination(total, page)
  const [isModal, setIsModal] = useState<boolean>(false)
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())

  const handleModal = () => setIsModal(!isModal)
  const handleEdit = (audio: Audio) => router.push(`/manage/audio/${audio.ulid}`)

  const handleCreate = () => router.push('/manage/audio/create')
  const handleChannel = (e: ChangeEvent<HTMLSelectElement>) => {
    router.push({ pathname: router.pathname, query: { ...router.query, channel: e.target.value, page: 1 } })
  }

  const handleDeleteSubmit = async () => {
    const ulids = Array.from(selectedKeys)
    if (ulids.length === 0) return

    handleLoading(true)
    const ret = await deleteManageAudios(ulids)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Delete), true)
      return
    }
    setSelectedKeys(new Set())
    handleModal()
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageAudioAll })
  }

  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const channelUlid = String(router.query.channel ?? '') || channels[0]!.ulid

  const columns: Column<Audio>[] = [
    {
      key: 'thumbnail',
      header: t('manage.form.thumbnail'),
      className: style.thumbnail,
      cell: (m) => <ExImage src={m.image || m.channel.avatar} width="54" height="54" />,
    },
    {
      key: 'title',
      header: t('manage.table.title'),
      sortable: true,
      sortValue: (m) => m.title,
      className: style.title,
      cell: (m) => (
        <a className={style.title_link} onClick={() => handleEdit(m)}>
          {m.title}
        </a>
      ),
    },
    {
      key: 'content',
      header: t('manage.table.content'),
      className: style.content,
      cell: (m) => m.content,
    },
    {
      key: 'encodeStatus',
      header: t('manage.table.encodeStatus'),
      className: style.normal,
      cell: (m) => <ManageEncodeStatus status={m.encodeStatus} />,
    },
    {
      key: 'viewCount',
      header: t('manage.table.view'),
      align: 'right',
      sortable: true,
      sortValue: (m) => m.viewCount,
      className: style.normal,
      cellClass: style.number,
      cell: (m) => m.viewCount,
    },
    {
      key: 'likeCount',
      header: t('manage.table.like'),
      align: 'right',
      sortable: true,
      sortValue: (m) => m.likeCount,
      className: style.normal,
      cellClass: style.number,
      cell: (m) => m.likeCount,
    },
    {
      key: 'detail',
      header: t('manage.table.detail'),
      align: 'center',
      className: style.narrow,
      cellClass: style.detail,
      cell: (m) =>
        m.encodeStatus === EncodeStatus.Done && (
          <Link href={`/media/audio/${m.ulid}`} className={style.detail_link}>
            <IconArrow size="16" type="external" />
          </Link>
        ),
    },
    {
      key: 'isPublished',
      header: t('manage.table.publish'),
      align: 'center',
      sortable: true,
      sortValue: (m) => (m.isPublished ? 1 : 0),
      className: style.narrow,
      cellClass: style.publish,
      cell: (m) => (
        <div className={style.publish_inner}>
          <Toggle isActive={m.isPublished} disable />
        </div>
      ),
    },
    {
      key: 'publishedAt',
      header: t('manage.table.publishedAt'),
      sortable: true,
      sortValue: (m) => toDate(m.publishedAt).getTime(),
      className: style.datetime,
      cell: (m) => formatDatetime(m.publishedAt),
    },
  ]

  const button = (
    <ManageHeader count={selectedKeys.size} ulid={channelUlid} options={channelOptions} onModal={handleModal} onChange={handleChannel}>
      <Button color="green" size="s" name={t('manage.button.new')} onClick={handleCreate} />
    </ManageHeader>
  )

  return (
    <Main title="Audio" type="table" isFooter={false} button={button}>
      <ManageTable
        table={{ datas: items, columns, rowKey: (m) => m.ulid }}
        selection={{ keys: selectedKeys, onChange: setSelectedKeys }}
        pagination={{ current: currentPage, total: totalPages, onChange: handlePage }}
        deletion={{ open: isModal, loading, onClose: handleModal, onAction: handleDeleteSubmit }}
      />
    </Main>
  )
}
