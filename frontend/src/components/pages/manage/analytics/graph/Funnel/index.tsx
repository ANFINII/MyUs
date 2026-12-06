import { useTranslation } from 'react-i18next'
import { AnalyticsSeriesOut } from 'api/schema/analytics'
import { AnalyticsMetric } from 'utils/constants/enum'
import { useAnalytics } from 'components/hooks/useAnalytics'
import style from '../../Analytics.module.scss'
import graph from '../Graph.module.scss'

const MIN_WIDTH = 3

interface Props {
  series: AnalyticsSeriesOut[]
}

export default function AnalyticsFunnel(props: Props): React.JSX.Element {
  const { series } = props

  const { t } = useTranslation()
  const { formatCount } = useAnalytics()

  const total = (metric: AnalyticsMetric) => (series.find((s) => s.metric === metric)?.counts ?? []).reduce((sum, value) => sum + value, 0)
  const steps = [
    { label: t('manage.analytics.impression'), value: total(AnalyticsMetric.Impression) },
    { label: t('manage.table.view'), value: total(AnalyticsMetric.View) },
    { label: t('manage.table.like'), value: total(AnalyticsMetric.Like) },
    { label: t('manage.analytics.subscribed'), value: total(AnalyticsMetric.Subscribe) },
  ]
  const first = steps[0]?.value ?? 0
  const title = t('manage.analytics.funnel')

  return (
    <section className={style.section}>
      <h2 className={style.section_title}>{title}</h2>
      {first === 0 && <p className={style.note}>{t('manage.analytics.empty')}</p>}
      {first > 0 && (
        <div className={graph.funnel}>
          {steps.map((step, i) => (
            <div key={step.label} className={graph.funnel_step}>
              {i > 0 && <span className={graph.funnel_rate}>{t('manage.analytics.funnelRate', { rate: (((step.value / (steps[i - 1]?.value || 1)) * 100).toFixed(1)) })}</span>}
              <div className={graph.funnel_row}>
                <span>{step.label}</span>
                <div className={graph.funnel_track}>
                  <div className={graph.funnel_bar} style={{ width: `${Math.max((step.value / first) * 100, MIN_WIDTH)}%` }} />
                </div>
                <span className={graph.funnel_value}>{formatCount(step.value)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
      <p className={style.note}>{t('manage.analytics.funnelNote')}</p>
    </section>
  )
}
