import { useTranslation } from 'react-i18next'
import { AnalyticsSourceCount } from 'types/internal/analytics'
import { useAnalytics } from 'components/hooks/useAnalytics'
import style from '../Analytics.module.scss'

interface Props {
  sources: AnalyticsSourceCount[]
}

export default function AnalyticsSources(props: Props): React.JSX.Element {
  const { sources } = props

  const { t } = useTranslation()
  const { formatCount } = useAnalytics()

  const total = sources.reduce((sum, s) => sum + s.count, 0)
  const max = sources[0]?.count ?? 0

  return (
    <section className={style.section}>
      <h2 className={style.section_title}>{t('manage.analytics.sources')}</h2>
      {sources.length === 0 && <p className={style.note}>{t('manage.analytics.sourceEmpty')}</p>}
      <div className={style.sources}>
        {sources.map((s) => (
          <div key={s.source} className={style.source}>
            <span className={style.source_label}>{t(`manage.analytics.source.${s.source}`)}</span>
            <div className={style.source_track}>
              <div className={style.source_bar} style={{ width: `${(s.count / max) * 100}%` }} />
            </div>
            <span className={style.source_count}>
              {formatCount(s.count)}
              <span className={style.source_rate}>{Math.round((s.count / total) * 100)}%</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
