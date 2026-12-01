import { useTranslation } from 'react-i18next'
import Chart from 'components/parts/Chart'
import style from '../Analytics.module.scss'

interface Props {
  retention: number[]
}

export default function AnalyticsRetention(props: Props): React.JSX.Element {
  const { retention } = props

  const { t } = useTranslation()

  const start = retention[0] ?? 0
  const rates = retention.map((count) => (start > 0 ? Math.min(100, Math.round((count / start) * 100)) : 0))
  const labels = retention.map((_, i) => `${Math.round((i / retention.length) * 100)}%`)
  const title = t('manage.analytics.retention')

  return (
    <section className={style.section}>
      <h2 className={style.section_title}>{title}</h2>
      {start === 0 && <p className={style.note}>{t('manage.analytics.empty')}</p>}
      {start > 0 && <Chart label={title} values={rates} labels={labels} formatValue={(value) => `${value}%`} />}
      <p className={style.note}>{t('manage.analytics.retentionNote')}</p>
    </section>
  )
}
