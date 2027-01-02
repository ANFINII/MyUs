import { useRef } from 'react'
import cx from 'utils/functions/cx'
import IconDots from 'components/parts/Icon/Dots'
import style from './ActionButton.module.scss'
import ActionList, { ActionItem } from '../List'

interface Props {
  open: boolean
  onMenu: () => void
  size?: 's' | 'm' | 'l'
  isRound?: boolean
  isOnGray?: boolean
  isBlue?: boolean
  disabled?: boolean
  listClassName?: string
  actionItems: ActionItem[]
}

export default function ActionButton(props: Props): React.JSX.Element {
  const { open, onMenu, size = 'm', isRound = false, isOnGray = false, isBlue = false, disabled = false, listClassName, actionItems } = props

  const actionRef = useRef<HTMLButtonElement>(null)

  return (
    <div className={cx(style.action, isRound && style.round, isOnGray && style.on_gray)}>
      <button ref={actionRef} className={style.action_button} disabled={disabled} onClick={onMenu}>
        <IconDots size="18" />
      </button>
      <div className={cx(style.action_list, listClassName)}>
        <ActionList open={open} onClose={onMenu} size={size} isBlue={isBlue} triggerRef={actionRef} items={actionItems} />
      </div>
    </div>
  )
}
