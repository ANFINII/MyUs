import { useTranslation } from 'react-i18next'
import Button from 'components/parts/Button'
import IconChevron from 'components/parts/Icon/Chevron'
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
      icon={<IconChevron size="16" weight="bold" type={isAllClosed ? 'down' : 'up'} />}
      className={style.side_button}
      onClick={onToggleAll}
    />
  )
}
