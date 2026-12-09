import cx from 'utils/functions/cx'
import style from './Frame.module.scss'

interface Props {
  isFramed?: boolean
  className?: string
  children: React.ReactNode
}

export default function AdvertiseFrame(props: Props): React.JSX.Element {
  const { isFramed = true, className, children } = props

  return <article className={cx(isFramed && style.frame, className)}>{children}</article>
}
