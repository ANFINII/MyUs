import { useTranslation } from 'react-i18next'
import { AnalyticsViewerLayerOut } from 'api/schema/analytics'
import cx from 'utils/functions/cx'
import { useAnalytics } from 'components/hooks/useAnalytics'
import style from '../Graph.module.scss'
import AnalyticsLegend from '../../Legend'
import AnalyticsLegendItem from '../../Legend/Item'
import AnalyticsNote from '../../Note'
import AnalyticsSection from '../../Section'

const LAYERS = ['once', 'occasional', 'frequent'] as const

interface Props {
  layer: AnalyticsViewerLayerOut
  previousLayer: AnalyticsViewerLayerOut
}

export default function AnalyticsLayer(props: Props): React.JSX.Element {
  const { layer, previousLayer } = props

  const { t } = useTranslation()
  const { formatCount } = useAnalytics()

  const rows = [
    { label: t('manage.analytics.currentPeriod'), value: layer },
    { label: t('manage.analytics.previousPeriod'), value: previousLayer },
  ]
  const title = t('manage.analytics.layer')

  return (
    <AnalyticsSection
      title={title}
      head={
        <AnalyticsLegend>
          {LAYERS.map((key) => (
            <AnalyticsLegendItem key={key}>
              <span className={cx(style.layer_swatch, style[`layer_${key}`])} />
              {t(`manage.analytics.layerType.${key}`)}
            </AnalyticsLegendItem>
          ))}
        </AnalyticsLegend>
      }
    >
      <div className={style.layer}>
        {rows.map((row) => {
          const total = row.value.once + row.value.occasional + row.value.frequent
          return (
            <div key={row.label} className={style.layer_row}>
              <span>{row.label}</span>
              <div className={style.layer_bar} role="img" aria-label={`${title} ${row.label}`}>
                {total > 0 &&
                  LAYERS.filter((key) => row.value[key] > 0).map((key) => (
                    <span
                      key={key}
                      className={cx(style.layer_segment, style[`layer_${key}`])}
                      style={{ width: `${(row.value[key] / total) * 100}%` }}
                      title={`${t(`manage.analytics.layerType.${key}`)} ${formatCount(row.value[key])}`}
                    >
                      {row.value[key] / total >= 0.1 && `${Math.round((row.value[key] / total) * 100)}%`}
                    </span>
                  ))}
              </div>
              <span className={style.layer_total}>{formatCount(total)}</span>
            </div>
          )
        })}
      </div>
      {layer.once + layer.occasional + layer.frequent === 0 && <AnalyticsNote>{t('manage.analytics.empty')}</AnalyticsNote>}
      <AnalyticsNote>{t('manage.analytics.layerNote')}</AnalyticsNote>
    </AnalyticsSection>
  )
}
