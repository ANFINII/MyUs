import { useTranslation } from 'react-i18next'
import { shortUrl } from 'utils/functions/media/chat'
import { ExternalLinkItem } from 'utils/functions/media/common'
import IconExternal from 'components/parts/Icon/External'
import IconGlobe from 'components/parts/Icon/Globe'
import LinkCard from 'components/widgets/Link/Card'

interface Props {
  item: ExternalLinkItem
  onRemove?: () => void
}

export default function ExternalLink(props: Props): React.JSX.Element {
  const { item, onRemove } = props
  const { href } = item

  const { t } = useTranslation()

  return <LinkCard href={href} title={shortUrl(href)} sub={<IconExternal size="12" />} badge={t('link.external')} icon={<IconGlobe size="28" />} isExternal onRemove={onRemove} />
}
