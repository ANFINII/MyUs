import { useTranslation } from 'react-i18next'
import Label from 'components/parts/Label'
import LimitedMark from 'components/widgets/LimitedMark'
import style from './Labels.module.scss'

interface Props {
  isLimited: boolean
  badge?: string
}

export default function CardMediaLabels(props: Props): React.JSX.Element {
  const { isLimited, badge } = props

  const { t } = useTranslation()

  if (!isLimited && !badge) return <></>

  return (
    <div className={style.labels}>
      {isLimited && <Label label={t('membership.limited')} icon={<LimitedMark />} color="dark" />}
      {badge && <Label label={badge} color="dark" />}
    </div>
  )
}
