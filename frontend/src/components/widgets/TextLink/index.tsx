import cx from 'utils/functions/cx'
import Link from 'components/parts/Link'
import style from './TextLink.module.scss'

interface Props {
  href: string
  className?: string
  isNewTab?: boolean
  children: React.ReactNode
}

export default function TextLink(props: Props): React.JSX.Element {
  const { href, className, isNewTab, children } = props

  return (
    <Link href={href} className={cx(style.text_link, className)} isNewTab={isNewTab}>
      {children}
    </Link>
  )
}
