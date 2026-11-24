import { useRef, useState, useEffect, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { SearchTagOut } from 'types/internal/user'
import { getSearchTag, putSearchTag } from 'api/internal/user'
import { FetchError } from 'utils/constants/enum'
import { searchPathname } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useDragSort } from 'components/hooks/useDragSort'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import ButtonClose from 'components/parts/Button/Close'
import ButtonSquare from 'components/parts/Button/Square'
import IconChevront from 'components/parts/Icon/Chevront'
import IconGrip from 'components/parts/Icon/Grip'
import Input from 'components/parts/Input'
import Link from 'components/parts/Link'
import HStack from 'components/parts/Stack/Horizontal'
import Toast from 'components/parts/Toast'
import styles from './SearchTagBar.module.scss'

export default function SearchTagBar(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { toast, handleToast } = useToast()
  const scrollRef = useRef<HTMLDivElement>(null)
  const [isILoading, setILoading] = useState<boolean>(false)
  const [isSearchtag, setIsSearchtag] = useState<boolean>(false)
  const [inputTag, setInputTag] = useState<string>('')
  const [searchTags, setSearchTags] = useState<SearchTagOut[]>([])
  const [editTags, setEditTags] = useState<SearchTagOut[]>([])
  const { dragIndex, dragOverIndex, dragItem } = useDragSort(editTags, setEditTags)

  useEffect(() => {
    const fetchSearchTag = async () => {
      const ret = await getSearchTag()
      if (ret.isErr()) return
      const data = ret.value
      const sortedData = data.sort((a: SearchTagOut, b: SearchTagOut) => a.sequence - b.sequence)
      setSearchTags(sortedData)
    }
    if (user.isActive) fetchSearchTag()
  }, [user])

  const visibleTags = user.isActive ? searchTags : []

  const hasChanges = () => {
    if (editTags.length !== searchTags.length) return true
    return editTags.some((tag, i) => tag.name !== searchTags[i]?.name)
  }

  const handleSearchtag = async () => {
    if (isSearchtag) {
      if (hasChanges()) {
        setILoading(true)
        const tags = editTags.map((tag, i) => ({ sequence: i + 1, name: tag.name }))
        const ret = await putSearchTag(tags)
        setILoading(false)
        if (ret.isErr()) {
          handleToast(errorMessage(ret.error, FetchError.Put), true)
          return
        }
        setSearchTags(tags)
      }
      setIsSearchtag(false)
    } else {
      setEditTags([...searchTags])
      setInputTag('')
      setIsSearchtag(true)
    }
  }

  const handleAdd = () => {
    const name = inputTag.trim()
    if (name === '') return
    const isDuplicate = editTags.some((tag) => tag.name === name)
    if (isDuplicate) return
    setEditTags([...editTags, { sequence: editTags.length + 1, name }])
    setInputTag('')
  }

  const handleDelete = (index: number) => setEditTags(editTags.filter((_, i) => i !== index))
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setInputTag(e.target.value)

  const handleScroll = (direction: number) => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft += direction
    }
  }

  return (
    <>
      <nav className={styles.searchtag}>
        <HStack justify="between">
          <HStack gap="3">
            <HStack gap="0.5">
              <ButtonSquare color="emerald" name={isSearchtag ? t('searchTag.done') : t('searchTag.tag')} loading={isILoading} onClick={handleSearchtag} />
              <Input
                placeholder={t('searchTag.name')}
                maxLength={30}
                value={inputTag}
                disabled={!user.isActive}
                className={cx(styles.input, isSearchtag && styles.active)}
                onChange={handleInput}
              />
              <ButtonSquare color="sakura" name={t('searchTag.add')} className={cx(styles.button, isSearchtag && styles.active)} onClick={handleAdd} />
            </HStack>
            <div ref={scrollRef} className={cx(styles.tags, isSearchtag && styles.active)}>
              <HStack gap="2.5">
                {isSearchtag
                  ? editTags.map((tag, index) => (
                      <div
                        key={tag.name}
                        className={cx(styles.tag_item, dragIndex === index && styles.dragging, dragOverIndex === index && styles.drag_over)}
                        {...dragItem(index)}
                      >
                        <span className={styles.drag_handle}>
                          <IconGrip size="12" />
                        </span>
                        <span className={styles.tag_name}>{tag.name}</span>
                        <ButtonClose size="xs" className={styles.delete_button} onClick={() => handleDelete(index)} />
                      </div>
                    ))
                  : visibleTags.map((tag) => (
                      <Link key={tag.sequence} href={`${searchPathname(router.pathname)}?search=${encodeURIComponent(tag.name)}`}>
                        {tag.name}
                      </Link>
                    ))}
              </HStack>
            </div>
          </HStack>
          <HStack>
            <div className={styles.arrow} onClick={() => handleScroll(-200)}>
              <IconChevront width="18" height="17" type="left" />
            </div>
            <div className={styles.arrow} onClick={() => handleScroll(200)}>
              <IconChevront width="18" height="17" type="right" />
            </div>
          </HStack>
        </HStack>
      </nav>
      <Toast {...toast} />
    </>
  )
}
