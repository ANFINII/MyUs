import { useTranslation } from 'react-i18next'
import IconBadge from 'components/parts/Icon/Badge'
import Label from 'components/parts/Label'

export default function ParentLabel(): React.JSX.Element {
  const { t } = useTranslation()

  return <Label label={t('media.relation.parents')} color="yellow" icon={<IconBadge size="12" />} />
}
