import { useTranslation } from 'react-i18next'
import { MoneyOut } from 'api/schema/payment'
import { AdFormat } from 'utils/constants/enum'
import { formatPrice } from 'utils/functions/price'
import TextLink from 'components/widgets/TextLink'
import style from './PriceSummary.module.scss'

const formatKeys = {
  [AdFormat.Image]: 'manage.advertise.formatImage',
  [AdFormat.Video]: 'manage.advertise.formatVideo',
} as const

interface Props {
  weeks: number
  format: AdFormat
  totalLabel: string
  total: MoneyOut
  weekly?: MoneyOut
  rate?: number
  notes: string[]
}

export default function PriceSummary(props: Props): React.JSX.Element {
  const { weeks, format, totalLabel, total, weekly, rate, notes } = props

  const { t, i18n } = useTranslation()

  return (
    <div className={style.box}>
      <p className={style.label}>{t('manage.advertise.price')}</p>
      <div className={style.summary}>
        <dl className={style.rows}>
          {weekly && (
            <div className={style.row}>
              <dt>{t('manage.advertise.weekly')}</dt>
              <dd>{formatPrice(weekly.amount, weekly.currency, i18n.language)}</dd>
            </div>
          )}
          <div className={style.row}>
            <dt>{t('manage.advertise.weeks')}</dt>
            <dd>{t('manage.advertise.weeksOption', { count: weeks })}</dd>
          </div>
          <div className={style.row}>
            <dt>{t('manage.advertise.format')}</dt>
            <dd>
              {t(formatKeys[format])}
              {rate !== undefined && <span className={style.rate}>{t('manage.advertise.rate', { rate: rate / 100 })}</span>}
            </dd>
          </div>
        </dl>
        <div className={style.total}>
          <span>{totalLabel}</span>
          <span className={style.total_price}>
            {formatPrice(total.amount, total.currency, i18n.language)}
            <span className={style.tax}>{t('membership.tax')}</span>
          </span>
        </div>
        <ul className={style.notes}>
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
        <TextLink href="/menu/commerce" className={style.terms} isNewTab>
          {t('menu.commerce.title')}
        </TextLink>
      </div>
    </div>
  )
}
