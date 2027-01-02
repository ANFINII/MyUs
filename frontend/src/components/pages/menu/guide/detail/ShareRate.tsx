import { useTranslation } from 'react-i18next'
import { CREATOR_RATE } from 'utils/constants/plan'
import style from './Detail.module.scss'

export default function ShareRate(): React.JSX.Element {
  const { t } = useTranslation()

  return (
    <div className={style.share}>
      <div className={style.share_rate}>
        {CREATOR_RATE}<small>%</small>
      </div>
      <p>{t('menu.guide.support.share')}</p>
      <div className={style.meter}>
        <span style={{ width: `${CREATOR_RATE}%` }} />
      </div>
      <div className={style.meter_label}>
        <span>{t('menu.guide.support.creator')}</span>
        <span>{t('menu.guide.support.platform')}</span>
      </div>
    </div>
  )
}
