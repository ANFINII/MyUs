import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { AnalyticsTocItem } from 'types/internal/analytics'
import { AnalyticsIn } from 'api/schema/analytics'
import { AnalyticsPeriod, MediaType } from 'utils/constants/enum'
import { useRouter } from 'components/hooks/useRouter'
import Button from 'components/parts/Button'
import IconCollapse from 'components/parts/Icon/Collapse'
import IconExpand from 'components/parts/Icon/Expand'
import SelectBox from 'components/parts/Input/SelectBox'
import AnalyticsSidePeriod from './Period'
import AnalyticsSideToc from './Toc'
import AnalyticsRange from '../Range'
import style from '../Analytics.module.scss'

export const TAB_KEYS = ['overview', 'viewer', 'source', 'works', 'earning'] as const

export type TabKey = (typeof TAB_KEYS)[number]

const TAB_COLORS: Record<TabKey, AnalyticsTocItem<TabKey>['color']> = {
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

  const isRange = params.countedFrom !== undefined
  const handlePeriod = (period: AnalyticsPeriod) => router.push({ pathname: router.pathname, query: { ...router.query, period, countedFrom: undefined, countedTo: undefined } })
  const handleRange = (countedFrom: string, countedTo: string) => router.push({ pathname: router.pathname, query: { ...router.query, countedFrom, countedTo } })
  const handleMediaType = (e: ChangeEvent<HTMLSelectElement>) => {
    router.push({ pathname: router.pathname, query: { ...router.query, mediaType: e.target.value || undefined } })
  }

  const mediaTypeOptions = [{ label: t('manage.analytics.all'), value: '' }, ...Object.values(MediaType).map((type) => ({ label: type, value: type }))]
  const tabLabels: Record<TabKey, string> = {
    overview: t('manage.analytics.tabOverview'),
    viewer: t('manage.analytics.tabViewer'),
    source: t('manage.analytics.tabSource'),
    works: t('manage.analytics.tabWorks'),
    earning: t('manage.analytics.tabEarning'),
  }
  const tabItems = TAB_KEYS.map((key) => ({ key, label: tabLabels[key], color: TAB_COLORS[key] }))

  return (
    <aside className={style.side}>
      <AnalyticsSidePeriod period={isRange ? undefined : params.period} onPeriod={handlePeriod}>
        <AnalyticsRange params={params} onApply={handleRange} />
      </AnalyticsSidePeriod>
      <SelectBox label={t('manage.analytics.media')} value={params.mediaType ?? ''} options={mediaTypeOptions} onChange={handleMediaType} />
      <div className={style.side_line} />
      <AnalyticsSideToc items={tabItems} selected={tab} onSelect={onTab} />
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
