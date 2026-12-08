import { useTranslation } from 'react-i18next'
import Button from 'components/parts/Button'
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
      icon={<IconExpand size="16" type={isAllClosed ? 'expand' : 'collapse'} />}
      className={style.side_button}
      onClick={onToggleAll}
    />
  )
}
