import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { deletePlaylist, postPlaylist } from 'api/internal/media/collection/playlist'
import { PlaylistOut, PlaylistListOut } from 'api/schema/media/collection/playlist'
import { FetchError } from 'utils/constants/enum'
import { toDate } from 'utils/functions/datetime'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import ButtonLink from 'components/parts/Button/Link'
import { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import Input from 'components/parts/Input'
import CheckBox from 'components/parts/Input/CheckBox'
import Toggle from 'components/parts/Input/Toggle'
import Modal from 'components/parts/Modal'
import DataListTable from 'components/widgets/DataListTable'
import table from 'components/widgets/DataListTable/DataListTable.module.scss'
import SelectionBar from 'components/widgets/SelectionBar'
import ManageHeader from '../_container/Header'
import style from '../Media.module.scss'

interface Props {
  data: PlaylistListOut
}

export default function Playlists(props: Props): React.JSX.Element {
  const { data } = props
  const { items } = data

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isPublished, setIsPublished] = useState<boolean>(false)
  const [title, setTitle] = useState<string>('')
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())

  const handleModal = () => setIsModal(!isModal)
  const handleEdit = (ulid: string) => router.push(`/manage/playlist/${ulid}`)
  const handlePublish = (e: ChangeEvent<HTMLInputElement>) => setIsPublished(e.target.checked)
  const handleTitle = (e: ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)

  const handleCreate = async () => {
    handleLoading(true)
    const ret = await postPlaylist({ audioUlid: '', title, isPublished })
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    router.push(`/manage/playlist/${ret.value.ulid}`)
  }

  const handleDeleteSubmit = async () => {
    const ulids = Array.from(selectedKeys)
    if (ulids.length === 0) return false

    handleLoading(true)
    const rets = await Promise.all(ulids.map((ulid) => deletePlaylist(ulid)))
    const ret = rets.find((r) => r.isErr())
    if (ret?.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Delete), true)
      return false
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.mediaPlaylists })
    setSelectedKeys(new Set())
    handleLoading(false)
    return true
  }

  const columns: Column<PlaylistOut>[] = [
    {
      key: 'thumbnail',
      header: t('manage.table.thumbnail'),
      className: table.thumbnail,
      cell: (p) => <ExImage src={p.thumbnail} width="96" height="54" />,
    },
    {
      key: 'title',
      header: t('manage.table.title'),
      sortable: true,
      sortValue: (p) => p.title,
      className: table.title,
      cell: (p) => (
        <a className={table.title_link} onClick={() => handleEdit(p.ulid)}>
          {p.title}
        </a>
      ),
    },
    {
      key: 'description',
      header: t('playlist.description'),
      className: table.content,
      cell: (p) => p.description,
    },
    {
      key: 'count',
      header: t('manage.table.audioCount'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.count,
      className: table.normal,
      cellClass: table.number,
      cell: (p) => p.count,
    },
    {
      key: 'detail',
      header: t('manage.table.detail'),
      align: 'center',
      className: table.narrow,
      cellClass: table.detail,
      cell: (p) => (
        <ButtonLink href={`/userpage/playlist/${p.ulid}`} background="row_gray" />
      ),
    },
    {
      key: 'isPublished',
      header: t('manage.table.publish'),
      align: 'center',
      sortable: true,
      sortValue: (p) => (p.isPublished ? 1 : 0),
      className: table.narrow,
      cellClass: table.publish,
      cell: (p) => (
        <div className={table.publish_inner}>
          <Toggle isActive={p.isPublished} disable />
        </div>
      ),
    },
    {
      key: 'updatedAt',
      header: t('manage.table.updatedAt'),
      sortable: true,
      sortValue: (p) => toDate(p.updatedAt).getTime(),
      className: table.datetime,
      cell: (p) => formatDatetime(p.updatedAt),
    },
  ]

  const button = (
    <ManageHeader>
      <Button name={t('manage.button.new')} color="green" size="s" onClick={handleModal} />
    </ManageHeader>
  )

  return (
    <Main title="Playlist" type="table" isFooter={false} button={button}>
      <DataListTable
        table={{ datas: items, columns, rowKey: (p) => p.ulid }}
        selection={{ keys: selectedKeys, onChange: setSelectedKeys }}
      />
      <SelectionBar count={selectedKeys.size} loading={loading} onClear={() => setSelectedKeys(new Set())} onDelete={handleDeleteSubmit} />
      <Modal
        open={isModal}
        onClose={handleModal}
        title={t('manage.button.new')}
        size="s"
        actions={[
          { name: t('action.create'), color: 'blue', loading, disabled: title.trim() === '', onClick: handleCreate },
          { name: t('action.cancel'), color: 'white', disabled: loading, onClick: handleModal },
        ]}
      >
        <div className={style.form}>
          <Input label={t('playlist.newTitle')} value={title} maxLength={100} onChange={handleTitle} />
          <CheckBox label={t('playlist.publish')} id="playlist_publish_new" checked={isPublished} onChange={handlePublish} />
        </div>
      </Modal>
    </Main>
  )
}
