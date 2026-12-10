import { useTranslation } from 'react-i18next'
import Badge from 'components/parts/Badge'
import IconBadge from 'components/parts/Icon/Badge'

export default function ParentLabel(): React.JSX.Element {
  const { t } = useTranslation()

  return <Badge label={t('media.relation.parents')} color="yellow" icon={<IconBadge size="12" />} />
}
