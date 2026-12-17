import { useState } from 'react'
import cx from 'utils/functions/cx'
import IconChevron from 'components/parts/Icon/Chevron'
import Link from 'components/parts/Link'
import style from './Title.module.scss'

interface Props {
  href: string
  title: string
}

export default function MiniPlayerTitle(props: Props): React.JSX.Element {
  const { href, title } = props

  const [isFlow, setIsFlow] = useState<boolean>(false)

  const handleTitle = (el: HTMLSpanElement | null) => {
    if (el) setIsFlow(el.scrollWidth > el.clientWidth)
  }

  return (
    <div className={cx(style.title, isFlow && style.flow)}>
      <Link href={href} className={style.link}>
        <span className={style.item}>
          <span ref={handleTitle} className={style.text}>
            {title}
          </span>
          <IconChevron size="12" type="right" className={style.chevron} />
        </span>
        {isFlow && (
          <span aria-hidden="true" className={cx(style.item, style.copy)}>
            <span className={style.text}>{title}</span>
            <IconChevron size="12" type="right" className={style.chevron} />
          </span>
        )}
      </Link>
    </div>
  )
}
