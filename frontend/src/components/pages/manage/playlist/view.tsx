import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { Playlist, PlaylistList } from 'types/internal/playlist'
import { postPlaylist } from 'api/internal/playlist'
import { FetchError } from 'utils/constants/enum'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import DataTable, { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import Input from 'components/parts/Input'
import CheckBox from 'components/parts/Input/CheckBox'
import Toggle from 'components/parts/Input/Toggle'
import Modal from 'components/parts/Modal'
import style from '../Media.module.scss'

interface Props {
  data: PlaylistList
}

export default function Playlists(props: Props): React.JSX.Element {
  const { data } = props
  const { items } = data

  const router = useRouter()
  const { t } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { loading, handleLoading } = useLoading()
  const { toast, handleToast } = useToast()
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isPublish, setIsPublish] = useState<boolean>(false)
  const [title, setTitle] = useState<string>('')

  const handleModal = () => setIsModal(!isModal)
  const handleEdit = (ulid: string) => router.push(`/manage/playlist/${ulid}`)
  const handlePublish = (e: ChangeEvent<HTMLInputElement>) => setIsPublish(e.target.checked)
  const handleTitle = (e: ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)

  const handleCreate = async () => {
    handleLoading(true)
    const ret = await postPlaylist({ title, publish: isPublish, audioUlid: '' })
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    router.push(`/manage/playlist/${ret.value.ulid}`)
  }

  const columns: Column<Playlist>[] = [
    {
      key: 'thumbnail',
      header: t('manage.table.thumbnail'),
      className: style.thumbnail,
      cell: (p) => p.image && <ExImage src={p.image} width="96" height="54" />,
    },
    {
      key: 'title',
      header: t('manage.table.title'),
      sortable: true,
      sortValue: (p) => p.title,
      className: style.title,
      cell: (p) => (
        <a className={style.title_link} onClick={() => handleEdit(p.ulid)}>
          {p.title}
        </a>
      ),
    },
    {
      key: 'count',
      header: t('manage.table.audioCount'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.count,
      className: style.normal,
      cellClass: style.number,
      cell: (p) => p.count,
    },
    {
      key: 'publish',
      header: t('manage.table.publish'),
      align: 'center',
      sortable: true,
      sortValue: (p) => (p.publish ? 1 : 0),
      className: style.narrow,
      cellClass: style.publish,
      cell: (p) => (
        <div className={style.publish_inner}>
          <Toggle isActive={p.publish} disable />
        </div>
      ),
    },
    {
      key: 'updated',
      header: t('manage.table.updated'),
      sortable: true,
      sortValue: (p) => new Date(p.updated).getTime(),
      className: style.datetime,
      cell: (p) => formatDatetime(new Date(p.updated)),
    },
  ]

  const button = <Button name={t('playlist.new')} color="green" size="s" onClick={handleModal} />

  return (
    <Main title="Playlist" type="table" toast={toast} isFooter={false} button={button}>
      <DataTable datas={items} columns={columns} rowKey={(p) => p.ulid} />
      <Modal
        open={isModal}
        onClose={handleModal}
        title={t('playlist.new')}
        size="s"
        actions={[
          { name: t('action.cancel'), color: 'white', disabled: loading, onClick: handleModal },
          { name: t('playlist.createOnly'), color: 'blue', loading, disabled: title.trim() === '', onClick: handleCreate },
        ]}
      >
        <div className={style.form}>
          <Input label={t('playlist.newTitle')} value={title} maxLength={100} onChange={handleTitle} />
          <CheckBox label={t('playlist.publish')} id="playlist_publish_new" checked={isPublish} onChange={handlePublish} />
        </div>
      </Modal>
    </Main>
  )
}
