import IconArrow from 'components/parts/Icon/Arrow'
import Link from 'components/parts/Link'
import style from './QuipHeader.module.scss'

interface Props {
  title: string
  href: string
}

export default function QuipHeader(props: Props): React.JSX.Element {
  const { title, href } = props

  return (
    <div className={style.header}>
      <Link href={href} className={style.back}>
        <IconArrow size="18" type="left" />
      </Link>
      <h1 className={style.title}>{title}</h1>
    </div>
  )
}
