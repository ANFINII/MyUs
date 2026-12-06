import { useTranslation } from 'react-i18next'
import Chart from 'components/parts/Chart'
import AnalyticsLegend from '../../Legend'
import AnalyticsLegendItem from '../../Legend/Item'
import AnalyticsLegendLine from '../../Legend/Line'
import AnalyticsNote from '../../Note'
import AnalyticsSection from '../../Section'

interface Props {
  retention: number[]
  averageRetention: number[]
}

export default function AnalyticsRetention(props: Props): React.JSX.Element {
  const { retention, averageRetention } = props

  const { t } = useTranslation()

  const toRates = (counts: number[]) => counts.map((count) => ((counts[0] ?? 0) > 0 ? Math.min(100, Math.round((count / counts[0]!) * 100)) : 0))
  const start = retention[0] ?? 0
  const rates = toRates(retention)
  const averageRates = toRates(averageRetention)
  const labels = retention.map((_, i) => `${Math.round((i / retention.length) * 100)}%`)
  const drops = rates.map((rate, i) => (rates[i - 1] ?? rate) - rate)
  const worst = drops.indexOf(Math.max(...drops))
  const title = t('manage.analytics.retention')

  return (
    <AnalyticsSection
      title={title}
      head={
        start > 0 && (
          <AnalyticsLegend>
            <AnalyticsLegendItem>
              <AnalyticsLegendLine />
              {t('manage.analytics.retentionThis')}
            </AnalyticsLegendItem>
            <AnalyticsLegendItem>
              <AnalyticsLegendLine isDash />
              {t('manage.analytics.retentionAverage')}
            </AnalyticsLegendItem>
          </AnalyticsLegend>
        )
      }
    >
      {start === 0 && <AnalyticsNote>{t('manage.analytics.empty')}</AnalyticsNote>}
      {start > 0 && (
        <Chart
          label={title}
          values={rates}
          previousValues={averageRates}
          labels={labels}
          previousLabel={t('manage.analytics.retentionAverage')}
          markers={drops[worst]! > 0 ? [{ index: worst, label: t('manage.analytics.retentionDrop', { position: labels[worst] }) }] : []}
          formatValue={(value) => `${value}%`}
        />
      )}
      <AnalyticsNote>{t('manage.analytics.retentionNote')}</AnalyticsNote>
    </AnalyticsSection>
  )
}
