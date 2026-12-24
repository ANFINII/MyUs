import { useState, useCallback, useEffect, useRef } from 'react'
import cx from 'utils/functions/cx'
import { useFullscreenLandscape } from 'components/hooks/useFullscreenLandscape'
import ExImage from 'components/parts/ExImage'
import IconChevron from 'components/parts/Icon/Chevron'
import IconFullscreen from 'components/parts/Icon/Fullscreen'
import HStack from 'components/parts/Stack/Horizontal'
import style from './ImageViewer.module.scss'

const IDLE_MS = 2500

interface Props {
  ulid?: string
  pages: string[]
  labels?: string[]
  isFillScreen?: boolean
  isRtl?: boolean
  onPage?: (page: number) => void
  renderEnd?: (onClose: () => void) => React.ReactNode
}

export default function ImageViewer(props: Props): React.JSX.Element {
  const { ulid, pages, labels, isFillScreen = false, isRtl = false, onPage, renderEnd } = props

  useFullscreenLandscape()
  const viewerRef = useRef<HTMLDivElement>(null)
  const idleRef = useRef<number>(0)
  const [page, setPage] = useState<number>(0)
  const [isFull, setIsFull] = useState<boolean>(false)
  const [isIdle, setIsIdle] = useState<boolean>(false)
  const [isEnd, setIsEnd] = useState<boolean>(false)
  const [viewUlid, setViewUlid] = useState<string | undefined>(ulid)

  const hasEnd = !!renderEnd

  if (viewUlid !== ulid) {
    setViewUlid(ulid)
    setPage(0)
    setIsEnd(false)
  }

  const handlePage = useCallback(
    (next: number) => {
      setPage(next)
      setIsEnd(false)
      onPage?.(next)
    },
    [onPage],
  )

  const handleEndClose = () => setIsEnd(false)

  const handlePrev = useCallback(() => {
    if (isEnd) {
      setIsEnd(false)
      return
    }
    handlePage(Math.max(page - 1, 0))
  }, [handlePage, isEnd, page])

  const handleNext = useCallback(() => {
    if (page === pages.length - 1 && hasEnd) {
      setIsEnd(true)
      return
    }
    handlePage(Math.min(page + 1, pages.length - 1))
  }, [handlePage, hasEnd, page, pages.length])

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
      if (e.key === 'ArrowLeft') (isRtl ? handleNext : handlePrev)()
      if (e.key === 'ArrowRight') (isRtl ? handlePrev : handleNext)()
      if (e.key === 'Escape' && isFull) setIsFull(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handlePrev, handleNext, isFull, isRtl])

  useEffect(() => {
    const handleChange = () => {
      const isFullscreen = !!document.fullscreenElement
      setIsFull(isFullscreen)
      if (isFullscreen && isFillScreen) {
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
  }, [isFillScreen, handleIdle])

  if (pages.length === 0) return <></>

  return (
    <div
      ref={viewerRef}
      className={cx(style.viewer, isFull && style.full, isRtl && style.rtl, isFillScreen && style.fill, isIdle && style.idle)}
      onMouseMove={isFull && isFillScreen ? handleIdle : undefined}
    >
      <div className={cx(style.display, isEnd && style.ended)}>
        <div className={style.prev} onClick={isRtl ? handleNext : handlePrev}>
          <IconChevron size="32" type="left" />
        </div>
        <div className={cx(style.page, isFillScreen && !isFull && style.zoom)} onClick={isFillScreen && !isFull ? handleFull : undefined}>
          <ExImage src={pages[page]} />
        </div>
        <div className={style.next} onClick={isRtl ? handlePrev : handleNext}>
          <IconChevron size="32" type="right" />
        </div>
        {isEnd && renderEnd && (
          <div className={style.end}>
            {renderEnd(handleEndClose)}
            <div className={cx(style.back, isRtl && style.right)} onClick={handleEndClose}>
              <IconChevron size="32" type={isRtl ? 'right' : 'left'} />
            </div>
          </div>
        )}
      </div>
      <div className={style.footer}>
        <p className={style.counter}>
          <HStack gap="1">
            <span>{page + 1}</span>
            <span>/</span>
            <span>{pages.length}</span>
          </HStack>
          {labels?.[page] && <span className={style.info}>{labels[page]}</span>}
        </p>
        <div className={style.thumbnails}>
          {pages.map((src, index) => (
            <div key={src} className={cx(style.thumbnail, index === page && style.active)} onClick={() => handlePage(index)}>
              <ExImage src={src} />
            </div>
          ))}
        </div>
        <div className={style.full_icon} onClick={handleFull}>
          <IconFullscreen size="16" type={isFull ? 'exit' : 'enter'} />
        </div>
      </div>
    </div>
  )
}
