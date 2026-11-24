import { useTranslation } from 'react-i18next'
import { Plan } from 'types/internal/payment'
import style from './PlanCompare.module.scss'

type FeatureKey = Exclude<Plan['features'][number]['key'], 'withAds'>

const FEATURE_KEYS: FeatureKey[] = ['basic', 'mediaPost', 'videoUpload', 'series', 'playlist', 'individualAds', 'hideGlobalAds', 'videoAdsOff', 'paidContent', 'paidChat', 'longHires']

interface Props {
  plans: Plan[]
}

export default function PlanCompare(props: Props): React.JSX.Element {
  const { plans } = props

  const { t } = useTranslation()

  const cellValue = (plan: Plan, key: FeatureKey): string => {
    const feature = plan.features.find((f) => f.key === key)
    if (feature === undefined) return '—'
    if (feature.value !== undefined) return feature.value
    return feature.count !== undefined ? String(feature.count) : '✓'
  }

  return (
    <div className={style.detail}>
      <div className={style.table_box}>
        <table className={style.table}>
          <thead>
            <tr>
              <th />
              {plans.map((plan) => (
                <th key={plan.name} scope="col">
                  {plan.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FEATURE_KEYS.map((key) => (
              <tr key={key}>
                <th scope="row">{t(`setting.payment.detail.name.${key}`)}</th>
                {plans.map((plan) => (
                  <td key={plan.name}>{cellValue(plan, key)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className={style.notes}>
        {FEATURE_KEYS.map((key) => (
          <div key={key} className={style.note}>
            <dt>{t(`setting.payment.detail.name.${key}`)}</dt>
            <dd>{t(`setting.payment.detail.description.${key}`)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
