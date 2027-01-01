import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import style from './QuipText.module.scss'

interface Props {
  className?: string
  children: React.ReactNode
}

export default function QuipText(props: Props): React.JSX.Element {
  const { className, children } = props

  const { t } = useTranslation()
  const [isOver, setIsOver] = useState<boolean>(false)
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const textRef = useRef<HTMLParagraphElement>(null)

  const handleRef = (element: HTMLParagraphElement) => {
    textRef.current = element

    const observer = new ResizeObserver(() => {
      if (!element.dataset.open) setIsOver(element.scrollHeight > element.clientHeight + 1)
    })

    observer.observe(element)

    return () => observer.disconnect()
  }

  const handleOpen = () => {
    if (isOpen) textRef.current?.scrollTo(0, 0)
    setIsOpen(!isOpen)
  }

  return (
    <div>
      <p ref={handleRef} className={cx(className, style.text, isOpen ? style.open : isOver && style.over)} data-open={isOpen || undefined}>
        {children}
      </p>
      {(isOver || isOpen) && (
        <button type="button" className={style.more} onClick={handleOpen}>
          {isOpen ? t('action.close') : t('action.more')}
        </button>
      )}
    </div>
  )
}
