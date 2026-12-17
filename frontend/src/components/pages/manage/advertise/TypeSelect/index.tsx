import { useTranslation } from 'react-i18next'
import { MoneyOut } from 'api/schema/payment'
import { AdType } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { formatPrice } from 'utils/functions/price'
import Badge from 'components/parts/Badge'
import style from './TypeSelect.module.scss'

interface Props {
  type: AdType
  weekly?: MoneyOut
  isOneLimit?: boolean
  onChange?: (type: AdType) => void
}

export default function TypeSelect(props: Props): React.JSX.Element {
  const { type, weekly, isOneLimit = false, onChange } = props

  const { t, i18n } = useTranslation()

  const isOneDisable = isOneLimit || (!onChange && type !== AdType.One)
  const isAllDisable = !onChange && type !== AdType.All

  const handleAll = () => onChange?.(AdType.All)

  const handleOne = () => {
    if (isOneDisable) return
    onChange?.(AdType.One)
  }

  return (
    <div className={style.box}>
      <p className={style.label}>{t('manage.advertise.type')}</p>
      <div className={style.cards}>
        <div className={cx(style.card, type === AdType.One && style.active, isOneDisable && style.disable, onChange && style.clickable)} onClick={handleOne}>
          <div className={style.header}>
            <span className={style.name}>{t('manage.advertise.one')}</span>
            <Badge label={t('manage.advertise.oneBadge')} color="gray" />
          </div>
          <p className={style.description}>{isOneLimit ? t('manage.advertise.oneLimit') : t('manage.advertise.oneDescription')}</p>
        </div>
        <div className={cx(style.card, type === AdType.All && style.active, isAllDisable && style.disable, onChange && style.clickable)} onClick={handleAll}>
          <div className={style.header}>
            <span className={style.name}>{t('manage.advertise.all')}</span>
            <Badge label={t('manage.advertise.allBadge')} color="yellow" />
          </div>
          <p className={style.description}>{t('manage.advertise.allDescription')}</p>
          {weekly && <p className={style.from}>{t('manage.advertise.weeklyFrom', { price: formatPrice(weekly.amount, weekly.currency, i18n.language) })}</p>}
        </div>
      </div>
    </div>
  )
}
