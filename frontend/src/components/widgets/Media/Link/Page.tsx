import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { PageLinkItem } from 'utils/functions/media/common'
import IconGlobe from 'components/parts/Icon/Globe'
import Link from 'components/parts/Link'
import style from './MediaLink.module.scss'

interface Props {
  item: PageLinkItem
}

export default function PageLink(props: Props): React.JSX.Element {
  const { item } = props
  const { title, to } = item

  const { t } = useTranslation()

  return (
    <Link href={to} className={style.media_link}>
      <span className={cx(style.thumb, style.none)}>
        <IconGlobe size="28" />
      </span>
      <span className={style.body}>
        <span className={style.media_type}>MyUs</span>
        <span className={style.title}>{title(t)}</span>
      </span>
    </Link>
  )
}
