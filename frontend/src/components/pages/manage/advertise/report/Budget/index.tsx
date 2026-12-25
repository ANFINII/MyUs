import { useTranslation } from 'react-i18next'
import { AdvertiseOut } from 'api/schema/advertise'
import { AdFormat } from 'utils/constants/enum'
import { adRest } from 'utils/functions/advertise'
import cx from 'utils/functions/cx'
import { formatPrice } from 'utils/functions/price'
import style from './Budget.module.scss'
import AnalyticsNote from '../../../analytics/Note'
import AnalyticsSection from '../../../analytics/Section'

interface Props {
  data: AdvertiseOut
}

export default function ReportBudget(props: Props): React.JSX.Element {
  const { data } = props
  const { format, price, playAmount, clickAmount } = data

  const { t, i18n } = useTranslation()

  const isVideo = format === AdFormat.Video
  const amountText = (amount: number) => formatPrice(amount, price.currency, i18n.language)
  const width = (amount: number) => ({ width: `${price.amount > 0 ? (amount / price.amount) * 100 : 0}%` })

  return (
    <AnalyticsSection title={t('manage.advertise.budget')}>
      <div className={style.bar}>
        <div className={style.play} style={width(playAmount)} />
        <div className={style.click} style={width(clickAmount)} />
      </div>
      <ul className={style.items}>
        {isVideo && (
          <li className={style.item}>
            <span className={cx(style.mark, style.play)} />
            {t('manage.advertise.play')}
            <span className={style.amount}>{amountText(playAmount)}</span>
          </li>
        )}
        <li className={style.item}>
          <span className={cx(style.mark, style.click)} />
          {t('manage.advertise.click')}
          <span className={style.amount}>{amountText(clickAmount)}</span>
        </li>
        <li className={style.item}>
          <span className={cx(style.mark, style.rest)} />
          {t('manage.advertise.budgetRest')}
          <span className={style.amount}>{amountText(adRest(data))}</span>
        </li>
      </ul>
      <AnalyticsNote>{isVideo ? t('manage.advertise.budgetVideoNote') : t('manage.advertise.budgetImageNote')}</AnalyticsNote>
    </AnalyticsSection>
  )
}
