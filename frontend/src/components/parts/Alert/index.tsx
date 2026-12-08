import cx from 'utils/functions/cx'
import IconAlert from 'components/parts/Icon/Alert'
import style from './Alert.module.scss'

type AlertType = 'info' | 'warning' | 'error'

interface Props {
  type?: AlertType
  isPlain?: boolean
  className?: string
  children: React.ReactNode
}

export default function Alert(props: Props): React.JSX.Element {
  const { type = 'info', isPlain, className, children } = props

  return (
    <div className={cx(style.alert, style[type], isPlain && style.plain, className)}>
      <span className={style.icon}>
        <IconAlert size="16" type={type} />
      </span>
      <div className={style.content}>{children}</div>
    </div>
  )
}
