import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnalyticsCard } from 'types/internal/analytics'
import { analyticsCardGroupMap, analyticsCardTabMap } from 'utils/constants/map'
import cx from 'utils/functions/cx'
import { useAnalytics } from 'components/hooks/useAnalytics'
import Badge from 'components/parts/Badge'
import ButtonExpand from 'components/parts/Button/Expand'
import Chart from 'components/parts/Chart'
import IconCaret from 'components/parts/Icon/Caret'
import Tabs from 'components/parts/Tabs'
import AnalyticsLegend from '../Legend'
import AnalyticsLegendItem from '../Legend/Item'
import AnalyticsLegendLine from '../Legend/Line'
import AnalyticsNote from '../Note'
import AnalyticsSection from '../Section'
import style from '../Analytics.module.scss'

interface Props {
  cards: AnalyticsCard[]
  countedFrom: Date
  isOpen?: boolean
  onToggle?: () => void
}

export default function AnalyticsSummary(props: Props): React.JSX.Element {
  const { cards, countedFrom, isOpen = true, onToggle } = props

  const { t } = useTranslation()
  const { dateLabels } = useAnalytics()
  const [tabKey, setTabKey] = useState<string>('reach')
  const [cardKey, setCardKey] = useState<string>('view')

  const tabItems = (['reach', 'watch', 'growth', 'earning'] as const)
    .filter((key) => cards.some((c) => analyticsCardTabMap[c.key] === key))
    .map((key) => ({ key, label: t(`manage.analytics.cardTab.${key}`) }))
  const currentTab = tabItems.some((item) => item.key === tabKey) ? tabKey : (tabItems[0]?.key ?? 'reach')
  const tabCards = cards.filter((c) => analyticsCardTabMap[c.key] === currentTab)
  const handleTab = (key: string) => {
    setTabKey(key)
    setCardKey(cards.find((c) => analyticsCardTabMap[c.key] === key)?.key ?? '')
  }

  const card = tabCards.find((c) => c.key === cardKey) ?? tabCards[0] ?? cards[0]!
  const title = t('manage.analytics.trend', { name: card.label })
  const labels = dateLabels(countedFrom, card.values.length, 1)

  return (
    <>
      <Tabs items={tabItems} selected={currentTab} type="pill" onSelect={handleTab} />
      <div className={style.cards}>
        {tabCards.map((c) => (
          <button key={c.key} type="button" className={cx(style.card, c.key === card.key && style.active)} onClick={() => setCardKey(c.key)}>
            <span className={style.card_label}>
              <span className={cx(style.card_dot, style[`card_dot_${analyticsCardGroupMap[c.key] ?? 'reach'}`])} />
              <span className={style.card_name}>{c.label}</span>
            </span>
            <span className={style.card_main}>
              <span className={style.card_total}>{c.total}</span>
              {c.isUp !== undefined && (
                <span className={style.chip} title={t('manage.analytics.rate', { rate: c.note })}>
                  <Badge label={c.note} color={c.isUp ? 'green' : 'red'} icon={<IconCaret size="10" type={c.isUp ? 'up' : 'down'} />} />
                </span>
              )}
              {c.isUp === undefined && c.note && <span className={style.card_note}>{c.note}</span>}
            </span>
            {c.sub && <span className={style.card_note}>{c.sub}</span>}
          </button>
        ))}
      </div>

      <AnalyticsSection
        title={title}
        className={!isOpen ? style.closed : undefined}
        head={
          <AnalyticsLegend>
            <AnalyticsLegendItem>
              <AnalyticsLegendLine />
              {t('manage.analytics.currentPeriod')}
            </AnalyticsLegendItem>
            <AnalyticsLegendItem>
              <AnalyticsLegendLine isDash />
              {t('manage.analytics.previousPeriod')}
            </AnalyticsLegendItem>
            {onToggle && <ButtonExpand title={isOpen ? t('action.collapse') : t('action.expand')} isExpand={isOpen} isAccordion onClick={onToggle} />}
          </AnalyticsLegend>
        }
      >
        {card.values.length === 0 ? (
          <AnalyticsNote>{t('manage.analytics.earningEmpty')}</AnalyticsNote>
        ) : (
          <Chart
            label={title}
            values={card.values}
            previousValues={card.previousValues}
            labels={labels}
            previousLabel={t('manage.analytics.previousPeriod')}
            formatValue={card.formatValue}
          />
        )}
        <AnalyticsNote>{t('manage.analytics.note')}</AnalyticsNote>
      </AnalyticsSection>
    </>
  )
}
