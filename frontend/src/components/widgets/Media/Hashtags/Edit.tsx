import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { putHashtags } from 'api/internal/media/metadata/hashtag'
import { HashtagOut } from 'api/schema/media/metadata/hashtag'
import { MediaPath } from 'utils/constants/enum'
import { mediaTypeMap } from 'utils/constants/map'
import { useDragSort } from 'components/hooks/useDragSort'
import { useToast } from 'components/hooks/useToast'
import Input from 'components/parts/Input'
import style from './Hashtags.module.scss'
import MediaEditArea from '../EditArea'

const HASHTAG_MAX_COUNT = 20
const HASHTAG_MAX_LENGTH = 30
const ALLOWED_PATTERN = /^[ぁ-んァ-ヶー一-龯a-zA-Z]+$/

const normalizeName = (raw: string): string => raw.trim().replace(/^#+/, '').toLowerCase()
const isValidName = (name: string): boolean => name.length > 0 && name.length <= HASHTAG_MAX_LENGTH && ALLOWED_PATTERN.test(name)

interface Props {
  hashtags: HashtagOut[]
  master: HashtagOut[]
  isMasterLoading: boolean
  mediaPath: MediaPath
  mediaUlid: string
  onSave: (hashtags: HashtagOut[]) => void
  onCancel: () => void
}

export default function HashtagsEdit(props: Props): React.JSX.Element {
  const { hashtags, master, isMasterLoading, mediaPath, mediaUlid, onSave, onCancel } = props

  const { t } = useTranslation()
  const { handleToast } = useToast()
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [inputTag, setInputTag] = useState<string>('')
  const [editTags, setEditTags] = useState<HashtagOut[]>([...hashtags])
  const drag = useDragSort(editTags, setEditTags)

  const isLimit = editTags.length >= HASHTAG_MAX_COUNT
  const normalizedInput = normalizeName(inputTag)
  const editNames = new Set(editTags.map((t) => t.name))
  const filteredMaster = master.filter((m) => !editNames.has(m.name) && (normalizedInput === '' || m.name.includes(normalizedInput)))
  const showNewRow = isValidName(normalizedInput) && !editNames.has(normalizedInput) && !master.some((m) => m.name === normalizedInput)

  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setInputTag(e.target.value)
  const handleDelete = (index: number) => setEditTags(editTags.filter((_, i) => i !== index))

  const handleAddMaster = (item: HashtagOut) => {
    setEditTags([...editTags, { ulid: item.ulid, name: item.name }])
    setInputTag('')
  }

  const handleAddNew = () => {
    setEditTags([...editTags, { ulid: '', name: normalizedInput }])
    setInputTag('')
  }

  const handleSave = async () => {
    setIsLoading(true)

    const ret = await putHashtags({
      mediaType: mediaTypeMap[mediaPath],
      mediaUlid,
      hashtags: editTags,
    })

    setIsLoading(false)
    if (ret.isErr()) {
      handleToast(t('hashtag.saveError'), true)
      return
    }
    onSave(ret.value)
    handleToast(t('hashtag.saved'), false)
  }

  const candidates = [
    ...(showNewRow
      ? [
          {
            key: normalizedInput,
            label: (
              <>
                #{normalizedInput} <span className={style.new_label}>{t('hashtag.new')}</span>
              </>
            ),
            onAdd: handleAddNew,
          },
        ]
      : []),
    ...filteredMaster.map((m) => ({ key: m.ulid, label: `#${m.name}`, onAdd: () => handleAddMaster(m) })),
  ]

  const chips = editTags.map((tag, index) => ({ key: tag.name, label: <span>#{tag.name}</span>, onDelete: () => handleDelete(index) }))

  return (
    <MediaEditArea
      input={<Input placeholder={t('hashtag.placeholder')} maxLength={HASHTAG_MAX_LENGTH} value={inputTag} onChange={handleInput} />}
      candidates={candidates}
      chips={chips}
      limitText={t('hashtag.limit')}
      emptyText={t('hashtag.empty')}
      isLimit={isLimit}
      isSearching={isMasterLoading}
      isSaving={isLoading}
      drag={drag}
      onCancel={onCancel}
      onSave={handleSave}
    />
  )
}
