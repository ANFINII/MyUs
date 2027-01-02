import { useTranslation } from 'react-i18next'
import { ExternalLinkItem, externalLinkTitle } from 'utils/functions/media/common'
import IconExternal from 'components/parts/Icon/External'
import IconGlobe from 'components/parts/Icon/Globe'
import LinkCard from 'components/widgets/Link/Card'
import style from './External.module.scss'

interface Props {
  item: ExternalLinkItem
  isFull?: boolean
  onRemove?: () => void
}

export default function ExternalLink(props: Props): React.JSX.Element {
  const { item, isFull, onRemove } = props
  const { href } = item

  const { t } = useTranslation()

  const sub = (
    <>
      <span>{new URL(href).host}</span>
      <IconExternal size="12" className={style.icon} />
    </>
  )

  return <LinkCard href={href} title={externalLinkTitle(href)} sub={sub} badge={t('link.external')} icon={<IconGlobe size="28" />} isExternal isFull={isFull} onRemove={onRemove} />
}
