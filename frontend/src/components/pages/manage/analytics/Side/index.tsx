import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { AnalyticsIn } from 'api/schema/analytics'
import { AnalyticsPeriod, MediaType } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useAnalytics } from 'components/hooks/useAnalytics'
import { useRouter } from 'components/hooks/useRouter'
import Button from 'components/parts/Button'
import IconCollapse from 'components/parts/Icon/Collapse'
import IconExpand from 'components/parts/Icon/Expand'
import SelectBox from 'components/parts/Input/SelectBox'
import Tabs from 'components/parts/Tabs'
import AnalyticsRange from '../Range'
import style from '../Analytics.module.scss'

export const TAB_KEYS = ['overview', 'viewer', 'source', 'works', 'earning'] as const

export type TabKey = (typeof TAB_KEYS)[number]

const TAB_COLORS: Record<TabKey, string> = {
  overview: 'main',
  viewer: 'viewer',
  source: 'reach',
  works: 'reaction',
  earning: 'watch',
}

interface Props {
  params: AnalyticsIn
  tab: TabKey
  isAllClosed: boolean
  onTab: (key: TabKey) => void
  onToggleAll: () => void
}

export default function AnalyticsSide(props: Props): React.JSX.Element {
  const { params, tab, isAllClosed, onTab, onToggleAll } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { periodItems } = useAnalytics()

  const isRange = params.countedFrom !== undefined
  const handlePeriod = (period: AnalyticsPeriod) => router.push({ pathname: router.pathname, query: { ...router.query, period, countedFrom: undefined, countedTo: undefined } })
  const handleRange = (countedFrom: string, countedTo: string) => router.push({ pathname: router.pathname, query: { ...router.query, countedFrom, countedTo } })
  const handleMediaType = (e: ChangeEvent<HTMLSelectElement>) => {
    router.push({ pathname: router.pathname, query: { ...router.query, mediaType: e.target.value || undefined } })
  }
  const handleTab = (key: TabKey) => () => onTab(key)

  const mediaTypeOptions = [{ label: t('manage.analytics.all'), value: '' }, ...Object.values(MediaType).map((type) => ({ label: type, value: type }))]
  const tabLabels: Record<TabKey, string> = {
    overview: t('manage.analytics.tabOverview'),
    viewer: t('manage.analytics.tabViewer'),
    source: t('manage.analytics.tabSource'),
    works: t('manage.analytics.tabWorks'),
    earning: t('manage.analytics.tabEarning'),
  }

  return (
    <aside className={style.side}>
      <div className={style.side_field}>
        <span className={style.side_label}>{t('manage.analytics.periodLabel')}</span>
        <Tabs items={periodItems} selected={isRange ? undefined : params.period} type="pill" className={style.side_tabs} onSelect={handlePeriod} />
        <AnalyticsRange params={params} onApply={handleRange} />
      </div>
      <SelectBox label={t('manage.analytics.media')} value={params.mediaType ?? ''} options={mediaTypeOptions} onChange={handleMediaType} />
      <div className={style.side_line} />
      <nav className={style.toc}>
        <span className={style.side_label}>{t('manage.analytics.kind')}</span>
        {TAB_KEYS.map((key) => (
          <button key={key} type="button" className={cx(style.toc_link, key === tab && style.toc_on)} onClick={handleTab(key)}>
            <span className={cx(style.toc_dot, style[`toc_dot_${TAB_COLORS[key]}`])} />
            {tabLabels[key]}
          </button>
        ))}
      </nav>
      <div className={style.side_line} />
      <Button
        name={t(isAllClosed ? 'manage.analytics.openAll' : 'manage.analytics.closeAll')}
        icon={isAllClosed ? <IconExpand size="16" /> : <IconCollapse size="16" />}
        className={style.side_button}
        onClick={onToggleAll}
      />
    </aside>
  )
}
