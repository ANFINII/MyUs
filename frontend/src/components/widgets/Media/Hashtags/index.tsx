import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getHashtags } from 'api/internal/media/metadata/hashtag'
import { HashtagOut } from 'api/schema/media/metadata/hashtag'
import { MediaPath } from 'utils/constants/enum'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Badge from 'components/parts/Badge'
import IconChevron from 'components/parts/Icon/Chevron'
import HashtagsEdit from './Edit'
import style from './Hashtags.module.scss'

interface Props {
  hashtags: HashtagOut[]
  mediaPath: MediaPath
  mediaUlid?: string
  isOwner?: boolean
  onUpdate?: (hashtags: HashtagOut[]) => void
}

export default function Hashtags(props: Props): React.JSX.Element {
  const { hashtags, mediaPath, mediaUlid, isOwner = false, onUpdate } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const [isEdit, setIsEdit] = useState<boolean>(false)
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const [isMasterLoading, setIsMasterLoading] = useState<boolean>(false)
  const [master, setMaster] = useState<HashtagOut[]>([])

  const canEdit = isOwner && mediaUlid !== undefined

  const handleCancel = () => setIsEdit(false)
  const handleOpen = () => setIsOpen(!isOpen)

  const handleRouter = (name: string) => {
    router.push({ pathname: `/media/${mediaPath}`, query: { search: name } })
  }

  const handleStart = async () => {
    setIsEdit(true)
    setIsMasterLoading(true)
    const ret = await getHashtags()
    setIsMasterLoading(false)
    if (ret.isErr()) {
      handleToast(t('hashtag.fetchError'), true)
      return
    }
    setMaster(ret.value)
  }

  const handleSave = (saved: HashtagOut[]) => {
    onUpdate?.(saved)
    setIsEdit(false)
    setIsOpen(saved.length > 0)
  }

  if (isEdit && mediaUlid !== undefined) {
    return (
      <HashtagsEdit
        hashtags={hashtags}
        master={master}
        isMasterLoading={isMasterLoading}
        mediaPath={mediaPath}
        mediaUlid={mediaUlid}
        onSave={handleSave}
        onCancel={handleCancel}
      />
    )
  }

  if (hashtags.length === 0 && !canEdit) return <></>

  return (
    <div className={style.hashtags}>
      {hashtags.length > 0 && (
        <div className={style.header} onClick={handleOpen}>
          <span className={style.label}>
            <IconChevron size="12" weight="medium" type={isOpen ? 'down' : 'right'} />
            <span className={style.text}>{t('hashtag.label')}</span>
          </span>
          {!isOpen && <span className={style.count}>{t('count.items', { count: hashtags.length })}</span>}
        </div>
      )}
      {(isOpen || hashtags.length === 0) && (
        <div className={style.list}>
          {hashtags.map((hashtag) => (
            <Badge key={hashtag.name} label={`#${hashtag.name}`} color="gray" onClick={() => handleRouter(hashtag.name)} />
          ))}
          {canEdit && (
            <span className={style.edit_button} onClick={handleStart}>
              ＋ {hashtags.length === 0 ? t('hashtag.select') : t('hashtag.add')}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
