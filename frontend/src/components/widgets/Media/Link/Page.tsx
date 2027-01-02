import { useTranslation } from 'react-i18next'
import { PageLinkItem } from 'utils/functions/media/common'
import IconGlobe from 'components/parts/Icon/Globe'
import LinkCard from 'components/widgets/Link/Card'

interface Props {
  item: PageLinkItem
  isFull?: boolean
  onRemove?: () => void
}

export default function PageLink(props: Props): React.JSX.Element {
  const { item, isFull, onRemove } = props
  const { title, to } = item

  const { t } = useTranslation()

  return <LinkCard href={to} title={title(t)} badge="MyUs" icon={<IconGlobe size="28" />} isFull={isFull} onRemove={onRemove} />
}
