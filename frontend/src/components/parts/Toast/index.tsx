import cx from 'utils/functions/cx'
import { useRouter } from 'components/hooks/useRouter'
import { ToastAction } from 'components/provider/ToastProvider'
import Button from 'components/parts/Button'
import ButtonClose from 'components/parts/Button/Close'
import style from './Toast.module.scss'

interface Props {
  content?: string
  isError?: boolean
  isToast?: boolean
  action?: ToastAction
  setIsToast?: React.Dispatch<React.SetStateAction<boolean>>
}

export default function Toast(props: Props): React.JSX.Element {
  const { content, isError, isToast, action, setIsToast } = props

  const router = useRouter()
  const handleClose = () => setIsToast?.(false)

  const handleAction = () => {
    if (!action) return
    handleClose()
    router.push(action.href)
  }

  return (
    <div className={cx(style.cover, isToast && style.active)}>
      <div className={cx(style.toast, isError && style.error, action && style.guide)}>
        <span className={style.content}>{content}</span>
        {action && <Button color="blue" size="s" name={action.name} className={style.action} onClick={handleAction} />}
        <ButtonClose background={action ? undefined : 'dark'} className={style.cross} onClick={handleClose} />
      </div>
    </div>
  )
}
