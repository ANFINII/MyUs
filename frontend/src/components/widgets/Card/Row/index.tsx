import cx from 'utils/functions/cx'
import style from './Row.module.scss'

interface Props {
  thumbnail: React.ReactNode
  className?: string
  children: React.ReactNode
}

export default function CardRow(props: Props): React.JSX.Element {
  const { thumbnail, className, children } = props

  return (
    <div className={cx(style.row, className)}>
      {thumbnail}
      <div className={style.info}>{children}</div>
    </div>
  )
}
