import { useState, useCallback, useEffect, useRef } from 'react'
import cx from 'utils/functions/cx'
import ExImage from 'components/parts/ExImage'
import IconChevront from 'components/parts/Icon/Chevront'
import IconCross from 'components/parts/Icon/Cross'
import IconExpand from 'components/parts/Icon/Expand'
import HStack from 'components/parts/Stack/Horizontal'
import style from './ImageViewer.module.scss'

const IDLE_MS = 2500

interface Props {
  pages: string[]
  onPage?: (page: number) => void
}

export default function ImageViewer(props: Props): React.JSX.Element {
  const { pages, onPage } = props

  const viewerRef = useRef<HTMLDivElement>(null)
  const idleRef = useRef<number>(0)
  const [page, setPage] = useState<number>(0)
  const [isFull, setIsFull] = useState<boolean>(false)
  const [isIdle, setIsIdle] = useState<boolean>(false)

  const handlePage = useCallback(
    (next: number) => {
      setPage(next)
      onPage?.(next)
    },
    [onPage],
  )

  const handlePrev = useCallback(() => handlePage(Math.max(page - 1, 0)), [handlePage, page])
  const handleNext = useCallback(() => handlePage(Math.min(page + 1, pages.length - 1)), [handlePage, page, pages.length])

  const handleFull = useCallback(() => {
    const viewer = viewerRef.current
    if (!viewer) return
    if (document.fullscreenElement) {
      document.exitFullscreen()
    } else {
      viewer.requestFullscreen()
    }
  }, [])

  const handleIdle = useCallback(() => {
    setIsIdle(false)
    window.clearTimeout(idleRef.current)
    idleRef.current = window.setTimeout(() => setIsIdle(true), IDLE_MS)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (e.key === 'ArrowLeft') handlePrev()
      if (e.key === 'ArrowRight') handleNext()
      if (e.key === 'Escape' && isFull) setIsFull(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handlePrev, handleNext, isFull])

  useEffect(() => {
    const handleChange = () => {
      const isFullscreen = !!document.fullscreenElement
      setIsFull(isFullscreen)
      if (isFullscreen) {
        handleIdle()
        return
      }
      window.clearTimeout(idleRef.current)
      setIsIdle(false)
    }
    document.addEventListener('fullscreenchange', handleChange)
    return () => {
      document.removeEventListener('fullscreenchange', handleChange)
      window.clearTimeout(idleRef.current)
    }
  }, [handleIdle])

  if (pages.length === 0) return <></>

  const counter = (
    <p className={style.counter}>
      <HStack gap="1">
        <span>{page + 1}</span>
        <span>/</span>
        <span>{pages.length}</span>
      </HStack>
    </p>
  )

  return (
    <div ref={viewerRef} className={cx(style.viewer, isFull && style.full, isIdle && style.idle)} onMouseMove={isFull ? handleIdle : undefined}>
      {isFull && (
        <div className={style.header}>
          {counter}
          <div className={style.close} onClick={handleFull}>
            <IconCross size="22" type="line" />
          </div>
        </div>
      )}
      <div className={style.display}>
        <div className={style.prev} onClick={handlePrev}>
          <IconChevront width="32" height="32" type="left" />
        </div>
        <div className={style.page}>
          <ExImage src={pages[page]} />
        </div>
        <div className={style.next} onClick={handleNext}>
          <IconChevront width="32" height="32" type="right" />
        </div>
      </div>
      <div className={style.footer}>
        {!isFull && counter}
        <div className={style.thumbnails}>
          {pages.map((src, index) => (
            <div key={src} className={cx(style.thumbnail, index === page && style.active)} onClick={() => handlePage(index)}>
              <ExImage src={src} />
            </div>
          ))}
        </div>
        {!isFull && (
          <div className={style.full_icon} onClick={handleFull}>
            <IconExpand size="20" />
          </div>
        )}
      </div>
    </div>
  )
}
