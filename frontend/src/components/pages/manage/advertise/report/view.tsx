import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AdvertiseOut, AdvertiseReportOut } from 'api/schema/advertise'
import { AdFormat, AdLogType } from 'utils/constants/enum'
import { isAdRunning } from 'utils/functions/advertise'
import cx from 'utils/functions/cx'
import { formatPrice } from 'utils/functions/price'
import { useAnalytics } from 'components/hooks/useAnalytics'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Badge from 'components/parts/Badge'
import Button from 'components/parts/Button'
import Chart from 'components/parts/Chart'
import ExImage from 'components/parts/ExImage'
import ReportBars from './Bars'
import ReportBudget from './Budget'
import style from './Report.module.scss'
import analytics from '../../analytics/Analytics.module.scss'
import AnalyticsSection from '../../analytics/Section'

interface Props {
  data: AdvertiseOut
  report: AdvertiseReportOut
}

export default function ManageAdvertiseReport(props: Props): React.JSX.Element {
  const { data, report } = props
  const { ulid, title, image, format, price, weeks, impression } = data
  const { playCount, chargedPlayCount, clickCount, chargedClickCount, countedFrom, playCounts, clickCounts, sources, medias } = report

  const isVideo = format === AdFormat.Video
  const isRunning = isAdRunning(data)

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { formatCount, dateLabels } = useAnalytics()
  const [type, setType] = useState<AdLogType>(isVideo ? AdLogType.Play : AdLogType.Click)

  const handleEdit = () => router.push(`/manage/advertise/${ulid}`)
  const handleBack = () => router.push('/manage/advertise')

  const isPlay = type === AdLogType.Play
  const values = isPlay ? playCounts : clickCounts
  const trend = t('manage.analytics.trend', { name: isPlay ? t('manage.advertise.play') : t('manage.advertise.click') })
  const rate = impression > 0 ? `${((clickCount / impression) * 100).toFixed(1)}%` : '-'

  const button = (
    <div className={style.buttons}>
      <Button name={t('action.edit')} size="s" onClick={handleEdit} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </div>
  )

  const countCard = (key: AdLogType, label: string, count: number, charged: number) => (
    <button type="button" className={cx(analytics.card, key === type && analytics.active)} onClick={() => setType(key)}>
      <span className={analytics.card_label}>{label}</span>
      <span className={analytics.card_total}>{formatCount(count)}</span>
      <span className={analytics.card_note}>{t('manage.advertise.charged', { count: formatCount(charged) })}</span>
    </button>
  )

  const totalCard = (label: string, total: string, note: string) => (
    <div className={style.total}>
      <span className={style.total_label}>{label}</span>
      <span className={style.total_value}>{total}</span>
      <span className={style.total_note}>{note}</span>
    </div>
  )

  return (
    <Main title="Advertise" type="table" isFooter={false} button={button}>
      <div className={analytics.analytics}>
        <AnalyticsSection>
          <div className={style.info}>
            <ExImage src={image} width="160" height="90" className={style.info_image} />
            <div className={style.info_text}>
              <span className={style.info_meta}>
                {t('manage.advertise.all')}・{isVideo ? t('manage.advertise.formatVideo') : t('manage.advertise.formatImage')}・{t('manage.advertise.weeksOption', { count: weeks })}・{formatPrice(price.amount, price.currency, i18n.language)}
              </span>
              <h2 className={style.info_title}>{title}</h2>
              <Badge label={isRunning ? t('manage.advertise.statusActive') : t('manage.advertise.statusEnded')} color={isRunning ? 'green' : 'gray'} />
            </div>
          </div>
        </AnalyticsSection>

        <div className={style.cards}>
          {totalCard(t('manage.analytics.impression'), formatCount(impression), t('manage.advertise.impressionNote'))}
          {isVideo && countCard(AdLogType.Play, t('manage.advertise.play'), playCount, chargedPlayCount)}
          {countCard(AdLogType.Click, t('manage.advertise.click'), clickCount, chargedClickCount)}
          {totalCard(t('manage.analytics.ctr'), rate, t('manage.advertise.rateNote'))}
        </div>

        <ReportBudget data={data} />

        <AnalyticsSection title={trend}>
          <Chart label={trend} values={values} labels={dateLabels(countedFrom, values.length, 1)} formatValue={formatCount} />
        </AnalyticsSection>

        <div className={analytics.columns}>
          <ReportBars title={t('manage.advertise.clickSource')} items={sources.map((s) => ({ label: t(`manage.advertise.source${s.source}`), count: s.count }))} />
          <ReportBars title={t('manage.advertise.clickMedia')} items={medias.map((m) => ({ label: m.mediaType, count: m.count }))} />
        </div>
      </div>
    </Main>
  )
}
