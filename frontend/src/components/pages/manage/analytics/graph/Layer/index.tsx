import { useTranslation } from 'react-i18next'
import { AnalyticsViewerLayerOut } from 'api/schema/analytics'
import cx from 'utils/functions/cx'
import { useAnalytics } from 'components/hooks/useAnalytics'
import style from '../../Analytics.module.scss'
import graph from '../Graph.module.scss'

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
    <section className={style.section}>
      <div className={style.section_head}>
        <h2 className={style.section_title}>{title}</h2>
        <div className={style.legend}>
          {LAYERS.map((key) => (
            <span key={key} className={style.legend_item}>
              <span className={cx(graph.layer_swatch, graph[`layer_${key}`])} />
              {t(`manage.analytics.layerType.${key}`)}
            </span>
          ))}
        </div>
      </div>
      <div className={graph.layer}>
        {rows.map((row) => {
          const total = row.value.once + row.value.occasional + row.value.frequent
          return (
            <div key={row.label} className={graph.layer_row}>
              <span>{row.label}</span>
              <div className={graph.layer_bar} role="img" aria-label={`${title} ${row.label}`}>
                {total > 0 &&
                  LAYERS.filter((key) => row.value[key] > 0).map((key) => (
                    <span
                      key={key}
                      className={cx(graph.layer_segment, graph[`layer_${key}`])}
                      style={{ width: `${(row.value[key] / total) * 100}%` }}
                      title={`${t(`manage.analytics.layerType.${key}`)} ${formatCount(row.value[key])}`}
                    >
                      {row.value[key] / total >= 0.1 && `${Math.round((row.value[key] / total) * 100)}%`}
                    </span>
                  ))}
              </div>
              <span className={graph.layer_total}>{formatCount(total)}</span>
            </div>
          )
        })}
      </div>
      {layer.once + layer.occasional + layer.frequent === 0 && <p className={style.note}>{t('manage.analytics.empty')}</p>}
      <p className={style.note}>{t('manage.analytics.layerNote')}</p>
    </section>
  )
}
