import cx from 'utils/functions/cx'
import style from './Frame.module.scss'

interface Props {
  className?: string
  children: React.ReactNode
}

export default function AdvertiseFrame(props: Props): React.JSX.Element {
  const { className, children } = props

  return <article className={cx(style.frame, className)}>{children}</article>
}
