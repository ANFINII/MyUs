import { KeyboardEvent, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { GuideFolds } from 'types/internal/guide'
import { GuideGroupKey, GuideKey } from 'utils/constants/guide'
import { guidePath } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useGuide } from 'components/hooks/useGuide'
import { useGuideSearch } from 'components/hooks/useGuideSearch'
import { useRouter } from 'components/hooks/useRouter'
import IconChevron from 'components/parts/Icon/Chevron'
import IconCross from 'components/parts/Icon/Cross'
import IconList from 'components/parts/Icon/List'
import Link from 'components/parts/Link'
import Highlight from './Highlight'
import style from './Nav.module.scss'
import GuideGroupIcon from '../../GroupIcon'
import GuideSearch from '../../Search'

interface Props {
  guideKey: GuideKey
  groupKey: GuideGroupKey
  folds: GuideFolds
  onFold: (key: GuideGroupKey, isOpen: boolean) => void
}

export default function GuideNav(props: Props): React.JSX.Element {
  const { guideKey, groupKey, folds, onFold } = props

  const router = useRouter()
  const { t } = useTranslation()
  const pages = useGuide()
  const listRef = useRef<HTMLDivElement>(null)
  const [isMenu, setIsMenu] = useState<boolean>(false)
  const [search, setSearch] = useState<string>('')
  const sections = useGuideSearch(search)

  const word = search.trim()
  const firstKey = sections[0]?.groups[0]?.keys[0]

  const handleMenu = () => setIsMenu(!isMenu)
  const handleClose = () => setIsMenu(false)

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && !e.nativeEvent.isComposing) handleClose()
  }

  const handleEnter = () => {
    if (word === '' || !firstKey) return
    handleClose()
    router.push(guidePath(firstKey))
  }

  useEffect(() => {
    const list = listRef.current
    const active = list?.querySelector<HTMLElement>('[aria-current]')
    if (!list || !active) return
    if (active.offsetTop + active.offsetHeight > list.clientHeight) list.scrollTop = active.offsetTop - list.clientHeight / 2
  }, [isMenu])

  return (
    <>
      <div className={style.bar}>
        <button type="button" aria-expanded={isMenu} onClick={handleMenu} onKeyDown={handleKeyDown}>
          <IconList size="16" />
          {t('toc')}
          <span>{t(`menu.guide.groups.${groupKey}`)}</span>
          <IconChevron size="12" type="down" className={style.chevron} />
        </button>
      </div>

      <nav className={cx(style.nav, isMenu && style.open)} aria-label={t('menu.guide.title')} onKeyDown={handleKeyDown}>
        <div className={style.head}>
          <GuideSearch value={search} isSmall className={style.search} onChange={setSearch} onEnter={handleEnter} />
          <button type="button" title={t('action.close')} className={style.close} onClick={handleClose}>
            <IconCross size="16" />
          </button>
        </div>

        <div ref={listRef} className={style.list}>
          {sections.map((section) => (
            <div key={section.key}>
              <h2>{t(`menu.guide.sections.${section.key}`)}</h2>
              {section.groups.map((group) => {
                const isOpen = word !== '' || (folds[group.key] ?? group.key === groupKey)
                return (
                  <div key={group.key}>
                    <button type="button" className={cx(style.group, group.key === groupKey && style.current)} aria-expanded={isOpen} onClick={() => onFold(group.key, !isOpen)}>
                      <GuideGroupIcon group={group.key} size="16" />
                      <span className={style.name}>{group.title}</span>
                      <span className={style.count}>{group.keys.length}</span>
                      <IconChevron size="12" type="right" className={style.chevron} />
                    </button>
                    {isOpen && (
                      <ul className={style.pages} onClick={handleClose}>
                        {group.keys.map((key) => (
                          <li key={key} aria-current={key === guideKey ? 'page' : undefined}>
                            <Link href={guidePath(key)} className={cx(style.page, key === guideKey && style.active)}>
                              <Highlight text={pages[key].title} word={word} />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
          {sections.length === 0 && <p className={style.empty}>{t('menu.guide.empty')}</p>}
        </div>
      </nav>
    </>
  )
}
