import { useTranslation } from 'react-i18next'
import { isNewMedia } from 'utils/functions/media/common'
import Label from 'components/parts/Label'
import LimitedMark from 'components/widgets/LimitedMark'
import style from './Labels.module.scss'

interface Props {
  isLimited: boolean
  publishedAt: Date
  badge?: string
}

export default function CardMediaLabels(props: Props): React.JSX.Element {
  const { isLimited, publishedAt, badge } = props

  const { t } = useTranslation()

  const isNew = isNewMedia(publishedAt)

  if (!isNew && !isLimited && !badge) return <></>

  return (
    <div className={style.labels}>
      {isNew && <Label label={t('media.new')} color="dark" />}
      {isLimited && <Label label={t('membership.limited')} icon={<LimitedMark />} color="dark" />}
      {badge && <Label label={badge} color="dark" />}
    </div>
  )
}
