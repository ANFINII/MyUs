import { useTranslation } from 'react-i18next'
import Button from 'components/parts/Button'
import IconCollapse from 'components/parts/Icon/Collapse'
import IconExpand from 'components/parts/Icon/Expand'
import style from '../../Analytics.module.scss'

interface Props {
  isAllClosed: boolean
  onToggleAll: () => void
}

export default function AnalyticsSideFold(props: Props): React.JSX.Element {
  const { isAllClosed, onToggleAll } = props

  const { t } = useTranslation()

  return (
    <Button
      name={t(isAllClosed ? 'manage.analytics.openAll' : 'manage.analytics.closeAll')}
      icon={isAllClosed ? <IconExpand size="16" /> : <IconCollapse size="16" />}
      className={style.side_button}
      onClick={onToggleAll}
    />
  )
}
