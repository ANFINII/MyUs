import { useTranslation } from 'react-i18next'
import { AnalyticsSourceOut } from 'api/schema/analytics'
import cx from 'utils/functions/cx'
import { useAnalytics } from 'components/hooks/useAnalytics'
import style from '../Graph.module.scss'
import AnalyticsNote from '../../Note'
import AnalyticsSection from '../../Section'

interface Props {
  sources: AnalyticsSourceOut[]
}

export default function AnalyticsSources(props: Props): React.JSX.Element {
  const { sources } = props

  const { t } = useTranslation()
  const { formatCount } = useAnalytics()

  const total = sources.reduce((sum, s) => sum + s.count, 0)
  const max = sources[0]?.count ?? 0

  return (
    <AnalyticsSection title={t('manage.analytics.sources')}>
      {sources.length === 0 && <AnalyticsNote>{t('manage.analytics.empty')}</AnalyticsNote>}
      <div className={style.sources}>
        {sources.map((s) => (
          <div key={s.source} className={style.source}>
            <span className={style.source_label}>{t(`manage.analytics.source.${s.source}`)}</span>
            <div className={style.source_track}>
              <div className={cx(style.source_bar, style[`source_${s.source.toLowerCase()}`])} style={{ width: `${(s.count / max) * 100}%` }} />
            </div>
            <span className={style.source_count}>
              {formatCount(s.count)}
              <span className={style.source_rate}>{Math.round((s.count / total) * 100)}%</span>
            </span>
          </div>
        ))}
      </div>
    </AnalyticsSection>
  )
}
