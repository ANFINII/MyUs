import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { useAnalytics } from 'components/hooks/useAnalytics'
import style from '../Graph.module.scss'
import AnalyticsLegend from '../../Legend'
import AnalyticsLegendItem from '../../Legend/Item'
import AnalyticsNote from '../../Note'
import AnalyticsSection from '../../Section'

interface LayerItem {
  label: string
  tone: number
}

interface Props {
  title: string
  note: string
  items: LayerItem[]
  layers: number[]
  previousLayers: number[]
}

export default function AnalyticsLayer(props: Props): React.JSX.Element {
  const { title, note, items, layers, previousLayers } = props

  const { t } = useTranslation()
  const { formatCount } = useAnalytics()

  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

  const rows = [
    { label: t('manage.analytics.currentPeriod'), values: layers },
    { label: t('manage.analytics.previousPeriod'), values: previousLayers },
  ]

  return (
    <AnalyticsSection
      title={title}
      head={
        <AnalyticsLegend>
          {items.map((item) => (
            <AnalyticsLegendItem key={item.label}>
              <span className={cx(style.layer_swatch, style[`layer_${item.tone}`])} />
              {item.label}
            </AnalyticsLegendItem>
          ))}
        </AnalyticsLegend>
      }
    >
      <div className={style.layer}>
        {rows.map((row) => {
          const total = sum(row.values)
          return (
            <div key={row.label} className={style.layer_row}>
              <span>{row.label}</span>
              <div className={style.layer_bar} role="img" aria-label={`${title} ${row.label}`}>
                {total > 0 &&
                  items.map((item, i) => {
                    const value = row.values[i] ?? 0
                    return (
                      value > 0 && (
                        <span key={item.label} className={cx(style.layer_segment, style[`layer_${item.tone}`])} style={{ width: `${(value / total) * 100}%` }} title={`${item.label} ${Math.round((value / total) * 1000) / 10}% ${formatCount(value)}`}>
                          {value / total >= 0.1 && `${Math.round((value / total) * 100)}%`}
                        </span>
                      )
                    )
                  })}
              </div>
              <span className={style.layer_total}>{formatCount(total)}</span>
            </div>
          )
        })}
      </div>
      {sum(layers) === 0 && <AnalyticsNote>{t('manage.analytics.empty')}</AnalyticsNote>}
      <AnalyticsNote>{note}</AnalyticsNote>
    </AnalyticsSection>
  )
}
