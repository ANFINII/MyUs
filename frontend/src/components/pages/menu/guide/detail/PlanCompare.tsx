import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'
import { Plan } from 'types/internal/payment'
import { usePlans } from 'components/hooks/usePlans'
import TextLink from 'components/widgets/TextLink'
import style from './Detail.module.scss'

type FeatureKey = Exclude<Plan['features'][number]['key'], 'withAds'>

const FEATURE_GROUPS: { key: 'post' | 'advertise' | 'sale' | 'analytics'; features: FeatureKey[] }[] = [
  { key: 'post', features: ['basic', 'mediaPost', 'videoUpload', 'live', 'playlist', 'series', 'aiChat'] },
  { key: 'advertise', features: ['individualAds', 'hideGlobalAds'] },
  { key: 'sale', features: ['paidContent', 'paidChat', 'highPriced', 'longHires', 'membership'] },
  { key: 'analytics', features: ['analytics'] },
]

export default function PlanCompare(): React.JSX.Element {
  const { t } = useTranslation()
  const allPlans = usePlans()

  const plans = [...allPlans.filter((plan) => plan.name === 'Free'), ...allPlans.filter((plan) => plan.name !== 'Free')]
  const keys = new Set(plans.flatMap((plan) => plan.features.map((f) => f.key)))
  const groups = FEATURE_GROUPS.map((group) => ({ ...group, features: group.features.filter((key) => keys.has(key)) }))

  const cellValue = (plan: Plan, key: FeatureKey): string => {
    const feature = plan.features.find((f) => f.key === key)
    if (feature === undefined) return ''
    if (feature.value !== undefined) return feature.value
    return feature.count !== undefined ? String(feature.count) : '✓'
  }

  return (
    <div className={style.plan}>
      <TextLink href="/setting/payment">
        {t('menu.guide.plan.link')}
      </TextLink>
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
            {groups.map((group) => (
              <Fragment key={group.key}>
                <tr className={style.group}>
                  <th colSpan={plans.length + 1} scope="rowgroup">
                    {t(`menu.guide.plan.groups.${group.key}`)}
                  </th>
                </tr>
                {group.features.map((key) => (
                  <tr key={key}>
                    <th scope="row">{t(`setting.payment.features.${key}`)}</th>
                    {plans.map((plan) => (
                      <td key={plan.name} className={cellValue(plan, key) === '' ? style.none : undefined}>
                        {cellValue(plan, key) || '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <div className={style.features}>
        {groups.map((group) => (
          <details key={group.key} className={style.feature}>
            <summary>{t('menu.guide.plan.groupDetail', { group: t(`menu.guide.plan.groups.${group.key}`) })}</summary>
            <dl>
              {group.features.map((key) => (
                <div key={key}>
                  <dt>{t(`setting.payment.features.${key}`)}</dt>
                  <dd>{t(`setting.payment.detail.description.${key}`)}</dd>
                </div>
              ))}
            </dl>
          </details>
        ))}
      </div>
    </div>
  )
}
