import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnalyticsIn } from 'api/schema/analytics'
import { dateLocal } from 'utils/functions/datetime'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import style from '../Analytics.module.scss'

const RANGE_MAX_DAYS = 365
const DAY_MS = 24 * 60 * 60 * 1000

interface Props {
  params: AnalyticsIn
  onApply: (countedFrom: string, countedTo: string) => void
}

export default function AnalyticsRange(props: Props): React.JSX.Element {
  const { params, onApply } = props

  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState<boolean>(params.countedFrom !== undefined)
  const [from, setFrom] = useState<string>(params.countedFrom ?? '')
  const [to, setTo] = useState<string>(params.countedTo ?? '')

  const now = new Date()
  const today = dateLocal(now)
  const days = Math.round((new Date(to).getTime() - new Date(from).getTime()) / DAY_MS) + 1
  const isValid = from !== '' && to !== '' && from <= to && to <= today && days <= RANGE_MAX_DAYS
  const presets = [
    { key: 'yesterday', label: t('manage.analytics.yesterday'), from: dateLocal(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)), to: dateLocal(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)) },
    { key: 'thisMonth', label: t('manage.analytics.thisMonth'), from: dateLocal(new Date(now.getFullYear(), now.getMonth(), 1)), to: today },
    { key: 'lastMonth', label: t('manage.analytics.lastMonth'), from: dateLocal(new Date(now.getFullYear(), now.getMonth() - 1, 1)), to: dateLocal(new Date(now.getFullYear(), now.getMonth(), 0)) },
  ]

  const handleOpen = () => setIsOpen(!isOpen)
  const handleFrom = (e: ChangeEvent<HTMLInputElement>) => setFrom(e.target.value)
  const handleTo = (e: ChangeEvent<HTMLInputElement>) => setTo(e.target.value)
  const handlePreset = (presetFrom: string, presetTo: string) => () => {
    setFrom(presetFrom)
    setTo(presetTo)
    onApply(presetFrom, presetTo)
  }
  const handleApply = () => onApply(from, to)

  return (
    <div className={style.range}>
      <Button name={t('manage.analytics.range')} size="s" onClick={handleOpen} />
      {isOpen && (
        <div className={style.range_panel}>
          <div className={style.range_presets}>
            {presets.map((preset) => (
              <Button key={preset.key} name={preset.label} size="s" onClick={handlePreset(preset.from, preset.to)} />
            ))}
          </div>
          <div className={style.range_dates}>
            <Input label={t('manage.analytics.rangeFrom')} type="date" name="countedFrom" value={from} onChange={handleFrom} />
            <span className={style.range_sep}>〜</span>
            <Input label={t('manage.analytics.rangeTo')} type="date" name="countedTo" value={to} onChange={handleTo} />
          </div>
          <p className={style.note}>{t('manage.analytics.rangeNote', { days: RANGE_MAX_DAYS })}</p>
          <Button name={t('manage.analytics.rangeApply')} color="purple" size="s" disabled={!isValid} onClick={handleApply} />
        </div>
      )}
    </div>
  )
}
