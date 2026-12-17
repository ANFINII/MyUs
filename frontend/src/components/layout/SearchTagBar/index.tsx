import { useRef, useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { getSearchTags } from 'api/internal/user'
import { SearchTagOut } from 'api/schema/user'
import { searchPathname } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'
import ButtonSquare from 'components/parts/Button/Square'
import IconChevron from 'components/parts/Icon/Chevron'
import Link from 'components/parts/Link'
import HStack from 'components/parts/Stack/Horizontal'
import SearchTagModal from 'components/widgets/Modal/SearchTag'
import styles from './SearchTagBar.module.scss'

export default function SearchTagBar(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const scrollRef = useRef<HTMLDivElement>(null)
  const [isModal, setIsModal] = useState<boolean>(false)
  const [searchTags, setSearchTags] = useState<SearchTagOut[]>([])

  useEffect(() => {
    const fetchSearchTag = async () => {
      const ret = await getSearchTags()
      if (ret.isErr()) return
      const data = ret.value
      const sortedData = data.sort((a: SearchTagOut, b: SearchTagOut) => a.sequence - b.sequence)
      setSearchTags(sortedData)
    }

    if (user.isActive) fetchSearchTag()
  }, [user])

  const visibleTags = user.isActive ? searchTags : []

  const handleModal = () => setIsModal(!isModal)

  const handleUpdate = (tags: SearchTagOut[]) => {
    setSearchTags(tags)
    setIsModal(false)
  }

  const handleScroll = (direction: number) => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft += direction
    }
  }

  return (
    <nav className={styles.searchtag}>
      <HStack justify="between">
        <HStack gap="4">
          <ButtonSquare color="emerald" name={t('searchTag.tag')} onClick={handleModal} />
          <div ref={scrollRef} className={styles.tags}>
            <HStack gap="4">
              {visibleTags.map((tag) => (
                <Link key={tag.sequence} href={`${searchPathname(router.pathname)}?search=${encodeURIComponent(tag.name)}`}>
                  {tag.name}
                </Link>
              ))}
            </HStack>
          </div>
        </HStack>
        <HStack>
          <div className={styles.arrow} onClick={() => handleScroll(-200)}>
            <IconChevron size="17" type="left" />
          </div>
          <div className={styles.arrow} onClick={() => handleScroll(200)}>
            <IconChevron size="17" type="right" />
          </div>
        </HStack>
      </HStack>
      <SearchTagModal key={String(isModal)} open={isModal} tags={searchTags} onClose={handleModal} onUpdate={handleUpdate} />
    </nav>
  )
}
