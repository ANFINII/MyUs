import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TocHeading } from 'types/internal/media/common'
import cx from 'utils/functions/cx'
import { findActiveHeading } from 'utils/functions/media/blog'
import { useClickOutside } from 'components/hooks/useClickOutside'
import style from './Bar.module.scss'

interface Props {
  title: string
  headings: TocHeading[]
  isTablet?: boolean
}

export default function TocBar(props: Props): React.JSX.Element {
  const { title, headings, isTablet = false } = props

  const { t } = useTranslation()
  const anchorRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)
  const [scrolled, setScrolled] = useState<number>(0)
  const [isShown, setIsShown] = useState<boolean>(false)
  const [isMenu, setIsMenu] = useState<boolean>(false)
  const [activeId, setActiveId] = useState<string>(headings[0]?.id ?? '')

  const activeIndex = Math.max(
    headings.findIndex((heading) => heading.id === activeId),
    0,
  )

  const active = headings[activeIndex]
  const progress = active ? ((activeIndex + 1) / headings.length) * 100 : scrolled

  const handleMenu = () => setIsMenu(!isMenu)

  useClickOutside({ actionRef: menuRef, triggerRef: buttonRef, isActive: isMenu, onClick: () => setIsMenu(false) })

  const handleHeading = (id: string) => {
    setIsMenu(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  useEffect(() => {
    const anchor = anchorRef.current
    const article = anchor?.parentElement
    const scroller = anchor?.closest('main')
    if (!anchor || !article || !scroller) return

    const handleScroll = () => {
      const heading = article.querySelector('h1')
      if (!heading) return
      const top = scroller.getBoundingClientRect().top
      const isPassed = heading.getBoundingClientRect().bottom <= top
      const elements = headings.map((item) => document.getElementById(item.id)).filter((element) => element !== null)
      const range = article.scrollHeight - scroller.clientHeight
      setIsShown(isPassed)
      if (!isPassed) setIsMenu(false)
      setScrolled(range > 0 ? Math.min(Math.max((top - article.getBoundingClientRect().top) / range, 0), 1) * 100 : 100)
      setActiveId(findActiveHeading(elements, scroller) ?? '')
    }

    scroller.addEventListener('scroll', handleScroll)
    return () => scroller.removeEventListener('scroll', handleScroll)
  }, [headings])

  return (
    <div ref={anchorRef} className={cx(style.anchor, isTablet && style.tablet)}>
      <nav className={cx(style.bar, isShown && style.shown)} aria-label={t('toc')}>
        <button ref={buttonRef} type="button" className={style.head} disabled={!active} aria-expanded={isMenu} onClick={handleMenu}>
          <span className={style.title}>{title}</span>
          {active && (
            <span className={style.select}>
              <span className={style.heading}>{active.text}</span>
              <span className={style.count}>
                {activeIndex + 1} / {headings.length}
              </span>
              <span className={style.chevron}>▾</span>
            </span>
          )}
        </button>
        <div className={style.progress}>
          <div className={style.progress_bar} style={{ width: `${progress}%` }} />
        </div>
        {isMenu && (
          <ul ref={menuRef} className={style.menu}>
            {headings.map((heading, index) => (
              <li key={heading.id}>
                <button type="button" className={cx(style.item, index === activeIndex && style.active)} onClick={() => handleHeading(heading.id)}>
                  {heading.text}
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>
    </div>
  )
}
