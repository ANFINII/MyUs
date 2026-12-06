import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import Chart from 'components/parts/Chart'
import style from '../../Analytics.module.scss'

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
    <section className={style.section}>
      <div className={style.section_head}>
        <h2 className={style.section_title}>{title}</h2>
        {start > 0 && (
          <div className={style.legend}>
            <span className={style.legend_item}>
              <span className={style.legend_line} />
              {t('manage.analytics.retentionThis')}
            </span>
            <span className={style.legend_item}>
              <span className={cx(style.legend_line, style.dash)} />
              {t('manage.analytics.retentionAverage')}
            </span>
          </div>
        )}
      </div>
      {start === 0 && <p className={style.note}>{t('manage.analytics.empty')}</p>}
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
      <p className={style.note}>{t('manage.analytics.retentionNote')}</p>
    </section>
  )
}
