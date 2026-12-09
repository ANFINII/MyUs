import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { isTranslationKey } from 'lib/i18n'
import { deletePlaylistAudio, getPlaylistsMe, postPlaylist, postPlaylistAudio } from 'api/internal/media/collection/playlist'
import { PlaylistOut } from 'api/schema/media/collection/playlist'
import { FetchError } from 'utils/constants/enum'
import { toDate } from 'utils/functions/datetime'
import { useLoading } from 'components/hooks/useLoading'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import ButtonCircle from 'components/parts/Button/Circle'
import IconPlus from 'components/parts/Icon/Plus'
import Input from 'components/parts/Input'
import CheckBox from 'components/parts/Input/CheckBox'
import SelectBox from 'components/parts/Input/SelectBox'
import Modal from 'components/parts/Modal'
import Empty from 'components/widgets/Status/Empty'
import LoginRequired from 'components/widgets/Status/LoginRequired'
import style from './PlaylistAdd.module.scss'

interface Props {
  audioUlid: string
  className?: string
}

export default function PlaylistAdd(props: Props): React.JSX.Element {
  const { audioUlid, className } = props

  const { t, i18n } = useTranslation()
  const { user } = useUser()
  const { loading, handleLoading } = useLoading()
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [isPublished, setIsPublished] = useState<boolean>(false)
  const [title, setTitle] = useState<string>('')
  const [error, setError] = useState<string>('')
  const [selectedUlid, setSelectedUlid] = useState<string>('')
  const [playlists, setPlaylists] = useState<PlaylistOut[]>([])

  const selected = playlists.find((p) => p.ulid === selectedUlid)
  const isAdded = selected?.audioUlids.includes(audioUlid) ?? false
  const options = playlists.map((p) => ({ label: p.title, value: p.ulid }))

  const handleError = (content: string) => setError(isTranslationKey(i18n, content) ? t(content) : content)
  const handleTitle = (e: ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)
  const handlePublish = (e: ChangeEvent<HTMLInputElement>) => setIsPublished(e.target.checked)
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setSelectedUlid(e.target.value)

  const handleModal = async () => {
    if (isModal) return setIsModal(false)
    setError('')
    setIsModal(true)
    if (!user.isActive) return
    const ret = await getPlaylistsMe()
    if (ret.isErr()) return handleError(errorMessage(ret.error, FetchError.Get))
    const items = ret.value.items
    setPlaylists(items)
    setSelectedUlid((items.find((p) => !p.audioUlids.includes(audioUlid)) ?? items[0])?.ulid ?? '')
  }

  const handleAdd = async () => {
    setIsSaving(true)
    const ret = await postPlaylistAudio(selectedUlid, { audioUlid })
    setIsSaving(false)
    if (ret.isErr()) return handleError(errorMessage(ret.error, FetchError.Post))
    setPlaylists((prev) => prev.map((p) => (p.ulid === selectedUlid ? { ...p, count: p.count + 1, audioUlids: [...p.audioUlids, audioUlid] } : p)))
  }

  const handleRemove = async () => {
    setIsSaving(true)
    const ret = await deletePlaylistAudio(selectedUlid, audioUlid)
    setIsSaving(false)
    if (ret.isErr()) return handleError(errorMessage(ret.error, FetchError.Delete))
    setPlaylists((prev) => prev.map((p) => (p.ulid === selectedUlid ? { ...p, count: p.count - 1, audioUlids: p.audioUlids.filter((u) => u !== audioUlid) } : p)))
  }

  const handleCreate = async () => {
    handleLoading(true)
    const ret = await postPlaylist({ audioUlid, title, isPublished })
    handleLoading(false)
    if (ret.isErr()) return handleError(errorMessage(ret.error, FetchError.Post))
    const playlist = { ulid: ret.value.ulid, title, description: '', isPublished, count: 1, thumbnail: '', updatedAt: toDate(), audioUlids: [audioUlid] }
    setPlaylists((prev) => [playlist, ...prev])
    setSelectedUlid(playlist.ulid)
    setTitle('')
    setIsPublished(false)
  }

  return (
    <>
      <ButtonCircle title={t('playlist.add')} icon={<IconPlus size="1.25em" />} background="dark" className={className} onClick={handleModal} />

      <Modal open={isModal} onClose={handleModal} title={t('playlist.add')} size="s">
        {user.isActive ? (
          <div className={style.content}>
            {playlists.length > 0 ? (
              <div className={style.select}>
                <SelectBox label={t('playlist.select')} value={selectedUlid} options={options} className={style.select_box} onChange={handleSelect} />
                {isAdded ? (
                  <Button name={t('action.delete')} color="red" size="s" loading={isSaving} className={style.add} onClick={handleRemove} />
                ) : (
                  <Button name={t('action.add')} color="blue" size="s" loading={isSaving} className={style.add} onClick={handleAdd} />
                )}
              </div>
            ) : (
              <Empty content={t('playlist.empty')} className={style.empty} />
            )}
            <div className={style.create}>
              <Input label={t('playlist.newTitle')} value={title} maxLength={100} onChange={handleTitle} />
              <div className={style.create_actions}>
                <CheckBox label={t('playlist.publish')} id={`playlist_publish_${audioUlid}`} checked={isPublished} onChange={handlePublish} />
                <Button name={t('playlist.create')} color="green" size="s" loading={loading} disabled={title.trim() === ''} onClick={handleCreate} />
              </div>
            </div>
            {error && <p className={style.error}>{error}</p>}
          </div>
        ) : (
          <LoginRequired className={style.login_required} />
        )}
      </Modal>
    </>
  )
}
