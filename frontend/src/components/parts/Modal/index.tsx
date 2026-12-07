import { useLayoutEffect, useRef } from 'react'
import cx from 'utils/functions/cx'
import Button from 'components/parts/Button'
import ButtonClose from 'components/parts/Button/Close'
import style from './Modal.module.scss'

interface Action {
  name: string
  color?: 'blue' | 'white' | 'red'
  loading?: boolean
  disabled?: boolean
  onClick: () => void
}

interface Props {
  open: boolean
  onClose: () => void
  title: string
  actions?: Action[]
  size?: 's' | 'm' | 'l'
  className?: string
  children: React.ReactNode
}

export default function Modal(props: Props): React.JSX.Element {
  const { open, onClose, title, children, actions, size = 'm', className } = props

  const ref = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  const handleBack = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === ref.current) onClose()
  }

  const handleCancel = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    e.preventDefault()
    onClose()
  }

  return (
    <dialog ref={ref} className={cx(style.modal, className)} onClick={handleBack} onCancel={handleCancel}>
      <div className={cx(style.container, style[size])}>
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
      </div>
    </dialog>
  )
}
