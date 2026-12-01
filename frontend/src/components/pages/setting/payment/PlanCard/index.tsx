import { useTranslation } from 'react-i18next'
import { Plan } from 'types/internal/payment'
import { MoneyOut } from 'api/schema/payment'
import cx from 'utils/functions/cx'
import { formatPrice } from 'utils/functions/price'
import style from './PlanCard.module.scss'

interface Props {
  plan: Plan
  price?: MoneyOut
  active: boolean
  current?: boolean
  onClick?: () => void
}

export default function PlanCard(props: Props): React.JSX.Element {
  const { plan, price, active, onClick, current = false } = props
  const { name, features } = plan

  const { t, i18n } = useTranslation()

  const cardFeatures = features.filter((feature) => !feature.isDetailOnly)

  const handleClick = current ? undefined : onClick

  return (
    <div className={cx(style.plan, active && style.active, handleClick && style.clickable, current && style.current)} onClick={handleClick}>
      <div className={style.header}>
        <div className={style.name}>
          {name}
          {current && <span className={style.current_label}>{t('setting.payment.current')}</span>}
        </div>
        {price && (
          <div className={style.price}>
            <span>{formatPrice(price.amount, price.currency, i18n.language)}</span>
            <span className={style.price_unit}>{t('setting.payment.perMonth')}</span>
          </div>
        )}
      </div>
      <ul className={style.features}>
        {cardFeatures.map((feature) => (
          <li key={feature.key} className={style.feature}>
            {t(`setting.payment.features.${feature.key}`)}
          </li>
        ))}
      </ul>
    </div>
  )
}
