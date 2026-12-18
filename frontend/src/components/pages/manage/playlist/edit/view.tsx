import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { putPlaylist } from 'api/internal/media/collection/playlist'
import { AudioOut } from 'api/schema/media'
import { PlaylistDetailOut } from 'api/schema/media/collection/playlist'
import { Fetch, FetchError } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useDragSort } from 'components/hooks/useDragSort'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import ButtonMove from 'components/parts/Button/Move'
import ButtonTrash from 'components/parts/Button/Trash'
import ExImage from 'components/parts/ExImage'
import IconGrip from 'components/parts/Icon/Grip'
import IconPlaylist from 'components/parts/Icon/Playlist'
import Input from 'components/parts/Input'
import CheckBox from 'components/parts/Input/CheckBox'
import Select from 'components/parts/Input/Select'
import Textarea from 'components/parts/Input/Textarea'
import HStack from 'components/parts/Stack/Horizontal'
import Empty from 'components/widgets/Status/Empty'
import style from './Edit.module.scss'

interface Props {
  data: PlaylistDetailOut
}

export default function ManagePlaylistEdit(props: Props): React.JSX.Element {
  const { data } = props
  const { ulid, thumbnailUlid, title, description, isPublished, audios } = data

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [editIsPublished, setEditIsPublished] = useState<boolean>(isPublished)
  const [editTitle, setEditTitle] = useState<string>(title)
  const [editDescription, setEditDescription] = useState<string>(description)
  const [editThumbnail, setEditThumbnail] = useState<string>(thumbnailUlid)
  const [editAudios, setEditAudios] = useState<AudioOut[]>(audios)
  const { dragIndex, dragOverIndex, dragItem } = useDragSort(editAudios, setEditAudios)

  const thumbnailAudio = editAudios.find((m) => m.ulid === editThumbnail) ?? editAudios[0]
  const thumbnailImage = thumbnailAudio ? thumbnailAudio.thumbnail || thumbnailAudio.channel.avatar : ''
  const thumbnailOptions = [{ label: t('playlist.thumbnailAuto'), value: '' }, ...editAudios.map((m) => ({ label: m.title, value: m.ulid }))]

  const handleBack = () => router.push('/manage/playlist')
  const handleTitle = (e: ChangeEvent<HTMLInputElement>) => setEditTitle(e.target.value)
  const handleDescription = (e: ChangeEvent<HTMLTextAreaElement>) => setEditDescription(e.target.value)
  const handleThumbnail = (e: ChangeEvent<HTMLSelectElement>) => setEditThumbnail(e.target.value)
  const handlePublish = (e: ChangeEvent<HTMLInputElement>) => setEditIsPublished(e.target.checked)
  const handleRemove = (index: number) => setEditAudios(editAudios.filter((_, i) => i !== index))

  const handleMove = (index: number, diff: number) => {
    const target = editAudios[index]
    const other = editAudios[index + diff]
    if (!target || !other) return
    setEditAudios(editAudios.map((audio, i) => (i === index ? other : i === index + diff ? target : audio)))
  }

  const handleSave = async () => {
    handleLoading(true)
    const thumbnail = editAudios.some((m) => m.ulid === editThumbnail) ? editThumbnail : ''
    const ret = await putPlaylist(ulid, { thumbnailUlid: thumbnail, title: editTitle, description: editDescription, isPublished: editIsPublished, audioUlids: editAudios.map((m) => m.ulid) })
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Put), true)
    await queryClient.invalidateQueries({ queryKey: queryKeys.mediaPlaylists })
    handleToast(Fetch.Save, false)
  }

  const button = (
    <HStack gap="4">
      <Button color="green" size="s" name={t('action.save')} loading={loading} disabled={editTitle.trim() === ''} onClick={handleSave} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Playlist" type="table" size="l" isFooter={false} button={button}>
      <section className={style.header}>
        <div className={style.thumbnail_box}>{thumbnailImage ? <ExImage src={thumbnailImage} className={style.thumbnail} /> : <IconPlaylist size="48" className={style.icon} />}</div>
        <div className={style.form}>
          <Input label={t('manage.form.title')} value={editTitle} maxLength={100} onChange={handleTitle} />
          <Textarea label={t('playlist.description')} value={editDescription} onChange={handleDescription} />
          <Select label={t('playlist.thumbnail')} value={editThumbnail} options={thumbnailOptions} full onChange={handleThumbnail} />
          <CheckBox label={t('playlist.publish')} id="playlist_publish_edit" checked={editIsPublished} onChange={handlePublish} />
        </div>
      </section>

      {editAudios.length > 0 ? (
        <ul className={style.list}>
          {editAudios.map((audio, index) => (
            <li key={audio.ulid} className={cx(style.item, dragIndex === index && style.dragging, dragOverIndex === index && style.drag_over)} {...dragItem(index)}>
              <IconGrip size="14" className={style.grip} />
              <span className={style.index}>{index + 1}</span>
              <ExImage src={audio.thumbnail || audio.channel.avatar} className={style.item_thumbnail} />
              <div className={style.item_text}>
                <div className={style.item_title}>{audio.title}</div>
                <div className={style.item_channel}>{audio.channel.name}</div>
              </div>
              <ButtonMove type="up" title={t('action.up')} size="l" background="blue" disabled={index === 0} onClick={() => handleMove(index, -1)} />
              <ButtonMove type="down" title={t('action.down')} size="l" background="blue" disabled={index === editAudios.length - 1} onClick={() => handleMove(index, 1)} />
              <ButtonTrash title={t('action.delete')} size="l" background="blue" onClick={() => handleRemove(index)} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty content={t('playlist.emptyAudio')} />
      )}
    </Main>
  )
}
