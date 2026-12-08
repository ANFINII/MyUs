import cx from 'utils/functions/cx'
import IconArrow from 'components/parts/Icon/Arrow'
import Link from 'components/parts/Link'
import style from './Link.module.scss'

interface Props {
  href: string
  background: 'row_gray' | 'row_blue'
  className?: string
}

export default function ButtonLink(props: Props): React.JSX.Element {
  const { href, background, className } = props

  return (
    <Link href={href} className={cx(style.link, style[background], className)}>
      <IconArrow size="20" type="circle" />
    </Link>
  )
}
