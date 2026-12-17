import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TocHeading } from 'types/internal/media/common'
import cx from 'utils/functions/cx'
import style from './Toc.module.scss'

const ACTIVE_RATIO = 0.3
const BOTTOM_GAP = 5

interface Props {
  headings: TocHeading[]
  className?: string
}

export default function Toc(props: Props): React.JSX.Element {
  const { headings, className } = props

  const { t } = useTranslation()
  const [activeId, setActiveId] = useState<string>(headings[0]?.id ?? '')
  const scrollRef = useRef<HTMLDivElement>(null)

  const topLevel = Math.min(...headings.map((heading) => heading.level))

  const activeIndex = Math.max(
    headings.findIndex((heading) => heading.id === activeId),
    0,
  )

  const progress = ((activeIndex + 1) / headings.length) * 100

  const followActive = (id: string) => {
    const container = scrollRef.current
    const button = container?.querySelector<HTMLElement>(`[data-toc-id="${id}"]`)
    if (!container || !button) return
    const margin = button.offsetHeight
    const top = button.offsetTop - margin
    const bottom = button.offsetTop + button.offsetHeight + margin
    if (top < container.scrollTop) {
      container.scrollTo({ top, behavior: 'smooth' })
    } else if (bottom > container.scrollTop + container.clientHeight) {
      container.scrollTo({ top: bottom - container.clientHeight, behavior: 'smooth' })
    }
  }

  useEffect(() => {
    const elements = headings.map((heading) => document.getElementById(heading.id)).filter((element) => element !== null)
    let currentId = ''

    const handleScroll = (e: Event) => {
      const scroller = e.target instanceof HTMLElement ? e.target : document.documentElement
      if (!elements[0] || !scroller.contains(elements[0])) return
      const isBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - BOTTOM_GAP
      const passed = elements.filter((element) => element.getBoundingClientRect().top < window.innerHeight * ACTIVE_RATIO)
      const id = (isBottom ? elements.at(-1) : passed.at(-1))?.id ?? elements[0].id
      if (id === currentId) return
      currentId = id
      setActiveId(id)
      followActive(id)
    }

    document.addEventListener('scroll', handleScroll, true)
    return () => document.removeEventListener('scroll', handleScroll, true)
  }, [headings])

  const handleHeading = (id: string) => {
    setActiveId(id)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <nav className={cx(style.toc, className)} aria-label={t('toc')}>
      <div className={style.header}>
        <span className={style.title}>{t('toc')}</span>
        <span className={style.count}>
          {activeIndex + 1} / {headings.length}
        </span>
      </div>
      <div className={style.progress}>
        <div className={style.progress_bar} style={{ width: `${progress}%` }} />
      </div>
      <div ref={scrollRef} className={style.scroll}>
        <ul className={style.list}>
          {headings.map((heading, index) => (
            <li key={heading.id}>
              <button
                type="button"
                data-toc-id={heading.id}
                className={cx(style.item, heading.level === topLevel ? style.main : style.sub, index < activeIndex && style.passed, index === activeIndex && style.active)}
                onClick={() => handleHeading(heading.id)}
              >
                <span className={style.text}>{heading.text}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
