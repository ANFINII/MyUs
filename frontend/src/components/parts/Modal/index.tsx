import { createPortal } from 'react-dom'
import cx from 'utils/functions/cx'
import Button from 'components/parts/Button'
import ButtonClose from 'components/parts/Button/Close'
import style from './Modal.module.scss'

interface Action {
  name: string
  color?: 'blue' | 'purple' | 'white' | 'red' | 'green' | 'gold'
  loading?: boolean
  disabled?: boolean
  onClick: () => void
}

interface Props {
  open: boolean
  onClose: () => void
  title: string
  actions?: Action[]
  footer?: React.ReactNode
  size?: 's' | 'm' | 'l' | 'xl'
  className?: string
  isBackLocked?: boolean
  children: React.ReactNode
}

export default function Modal(props: Props): React.JSX.Element {
  const { open, onClose, title, actions, footer, size = 'm', className, isBackLocked, children } = props

  const handleBack = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && !isBackLocked) onClose()
  }

  return createPortal(
    <div className={cx(style.modal, open && style.open, className)} onClick={handleBack}>
      <div role="dialog" aria-label={title} className={cx(style.container, style[size])}>
        <header className={style.header}>
          <h2 className={style.title}>{title}</h2>
          <ButtonClose size="l" onClick={onClose} />
        </header>
        <div className={style.content}>{children}</div>
        {actions && (
          <footer className={style.footer}>
            {[...actions].reverse().map((action, index) => (
              <Button key={index} {...action} />
            ))}
          </footer>
        )}
        {footer && <footer className={style.footer}>{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}
