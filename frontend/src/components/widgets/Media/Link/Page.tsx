import { useTranslation } from 'react-i18next'
import { PageLinkItem } from 'utils/functions/media/common'
import IconGlobe from 'components/parts/Icon/Globe'
import LinkCard from 'components/widgets/Link/Card'

interface Props {
  item: PageLinkItem
}

export default function PageLink(props: Props): React.JSX.Element {
  const { item } = props
  const { title, to } = item

  const { t } = useTranslation()

  return <LinkCard href={to} title={title(t)} badge="MyUs" icon={<IconGlobe size="28" />} />
}
