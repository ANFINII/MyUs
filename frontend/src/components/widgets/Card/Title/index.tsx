import cx from 'utils/functions/cx'
import style from './Title.module.scss'

interface Props {
  title: string
  lines?: 1 | 2 | 3
  className?: string
}

export default function CardTitle(props: Props): React.JSX.Element {
  const { title, lines = 2, className } = props

  return (
    <div title={title} className={cx(style.title, lines === 1 && style.lines_1, lines === 3 && style.lines_3, className)}>
      {title}
    </div>
  )
}
