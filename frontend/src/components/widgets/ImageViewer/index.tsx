import { useState, useCallback, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import cx from 'utils/functions/cx'
import ExImage from 'components/parts/ExImage'
import IconChevron from 'components/parts/Icon/Chevron'
import IconFullscreen from 'components/parts/Icon/Fullscreen'
import HStack from 'components/parts/Stack/Horizontal'
import style from './ImageViewer.module.scss'

const IDLE_MS = 2500
const PINNED_QUERY = '(max-width: 760px) and (orientation: portrait)'

const scrollToCenter = (element: HTMLDivElement | null) => {
  const list = element?.parentElement
  if (!element || !list) return
  const item = element.getBoundingClientRect()
  const area = list.getBoundingClientRect()
  list.scrollBy({ left: item.left + item.width / 2 - (area.left + area.width / 2), behavior: 'smooth' })
}

type FullType = 'fit' | 'float'

interface Props {
  pages: string[]
  thumbnails?: string[]
  labels?: string[]
  isFillScreen?: boolean
  isRtl?: boolean
  isPinned?: boolean
  isTall?: boolean
  onPage?: (page: number) => void
  renderPrev?: (onClose: () => void) => React.ReactNode
  renderNext?: (onClose: () => void) => React.ReactNode
}

export default function ImageViewer(props: Props): React.JSX.Element {
  const { pages, thumbnails = pages, labels, isFillScreen = false, isRtl = false, isPinned = false, isTall = false, onPage, renderPrev, renderNext } = props

  const idleRef = useRef<number>(0)
  const [page, setPage] = useState<number>(0)
  const [fullType, setFullType] = useState<FullType>()
  const [isIdle, setIsIdle] = useState<boolean>(false)

  const firstPage = renderPrev ? -1 : 0
  const lastPage = renderNext ? pages.length : pages.length - 1
  const viewPage = Math.min(Math.max(page, 0), pages.length - 1)
  const isNext = page > viewPage
  const renderConfirm = isNext ? renderNext : renderPrev
  const isConfirm = page !== viewPage && !!renderConfirm

  const handlePage = useCallback(
    (next: number) => {
      setPage(next)
      onPage?.(next)
    },
    [onPage],
  )

  const handleClose = () => handlePage(viewPage)
  const handlePrev = useCallback(() => handlePage(Math.max(page - 1, firstPage)), [handlePage, page, firstPage])
  const handleNext = useCallback(() => handlePage(Math.min(page + 1, lastPage)), [handlePage, page, lastPage])

  const handleIdle = useCallback(() => {
    setIsIdle(false)
    window.clearTimeout(idleRef.current)
    idleRef.current = window.setTimeout(() => setIsIdle(true), IDLE_MS)
  }, [])

  const handleExit = useCallback(() => {
    window.clearTimeout(idleRef.current)
    setIsIdle(false)
    setFullType(undefined)
  }, [])

  const handleFull = () => {
    if (fullType) return handleExit()
    const next = isPinned && window.matchMedia(PINNED_QUERY).matches ? 'float' : 'fit'
    setFullType(next)
    if (next === 'fit' && isFillScreen) handleIdle()
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (e.key === 'ArrowLeft') (isRtl ? handleNext : handlePrev)()
      if (e.key === 'ArrowRight') (isRtl ? handlePrev : handleNext)()
      if (e.key === 'Escape') handleExit()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handlePrev, handleNext, handleExit, isRtl])

  useEffect(() => () => window.clearTimeout(idleRef.current), [])

  if (pages.length === 0) return <></>

  const content = (
    <>
      <div className={cx(style.display, isConfirm && style.confirmed)}>
        <div className={style.prev} onClick={isRtl ? handleNext : handlePrev}>
          <IconChevron size="32" type="left" />
        </div>
        <div className={style.page}>
          <ExImage src={pages[viewPage]} />
        </div>
        <div className={style.next} onClick={isRtl ? handlePrev : handleNext}>
          <IconChevron size="32" type="right" />
        </div>
        {isConfirm && (
          <div className={style.confirm}>
            {renderConfirm(handleClose)}
            <div className={cx(style.back, isNext === isRtl && style.right)} onClick={handleClose}>
              <IconChevron size="32" type={isNext === isRtl ? 'right' : 'left'} />
            </div>
          </div>
        )}
      </div>
      <div className={style.footer}>
        <p className={style.counter}>
          <HStack gap="1">
            <span>{viewPage + 1}</span>
            <span>/</span>
            <span>{pages.length}</span>
          </HStack>
          {labels?.[viewPage] && <span className={style.info}>{labels[viewPage]}</span>}
        </p>
        <div className={style.thumbnails}>
          {pages.map((src, index) => (
            <div key={src} ref={index === viewPage ? scrollToCenter : undefined} className={cx(style.thumbnail, index === viewPage && style.active)} onClick={() => handlePage(index)}>
              <ExImage src={thumbnails[index]} />
            </div>
          ))}
        </div>
        <div className={style.full_icon} onClick={handleFull}>
          <IconFullscreen size="16" type={fullType ? 'exit' : 'enter'} />
        </div>
      </div>
    </>
  )

  const isFit = fullType === 'fit' && isFillScreen

  return (
    <>
      <div className={cx(style.viewer, isRtl && style.rtl, isFillScreen && style.fill, isPinned && style.pinned, isTall && style.tall)}>{content}</div>
      {fullType &&
        createPortal(
          <div className={cx(style.viewer, style.full, style.overlay, fullType === 'float' && style.float, isRtl && style.rtl, isFit && style.fill, isIdle && style.idle)} onMouseMove={isFit ? handleIdle : undefined}>
            {content}
          </div>,
          document.body,
        )}
    </>
  )
}
