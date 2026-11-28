import { ChangeEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { useClickOutside } from 'components/hooks/useClickOutside'
import IconCalendar from 'components/parts/Icon/Calendar'
import style from './DateSelect.module.scss'

const PAST_YEARS = 120
const FUTURE_YEARS = 5
const PAST_INITIAL_AGE = 30
const MINUTE_STEP = 5
const POPUP_GAP = 6

type DateMode = 'past' | 'future'
type PartKey = 'year' | 'month' | 'day' | 'hour' | 'minute'
type Parts = Record<PartKey, number>

interface Bounds {
  min: Date
  max: Date
}

const pad = (n: number): string => String(n).padStart(2, '0')
const range = (start: number, end: number, step: number = 1): number[] => Array.from({ length: Math.floor((end - start) / step) + 1 }, (_, i) => start + i * step)
const daysInMonth = (year: number, month: number): number => new Date(year, month, 0).getDate()
const floorMinute = (minute: number): number => Math.floor(minute / MINUTE_STEP) * MINUTE_STEP

const toParts = (date: Date, isTime: boolean): Parts => ({
  year: date.getFullYear(),
  month: date.getMonth() + 1,
  day: date.getDate(),
  hour: isTime ? date.getHours() : 0,
  minute: isTime ? floorMinute(date.getMinutes()) : 0,
})

const partsDate = (p: Parts): Date | undefined => (p.day > daysInMonth(p.year, p.month) ? undefined : new Date(p.year, p.month - 1, p.day, p.hour, p.minute))

const dateBounds = (mode: DateMode, isTime: boolean): Bounds => {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (mode === 'past') return { min: new Date(now.getFullYear() - PAST_YEARS, 0, 1), max: isTime ? now : today }
  const step = MINUTE_STEP * 60000
  return { min: isTime ? new Date(Math.ceil(now.getTime() / step) * step) : today, max: new Date(now.getFullYear() + FUTURE_YEARS, 11, 31, 23, 60 - MINUTE_STEP) }
}

const clampDate = (date: Date, bounds: Bounds): Date => {
  if (date < bounds.min) return new Date(bounds.min)
  if (date > bounds.max) return new Date(bounds.max)
  return date
}

const initialDate = (mode: DateMode, isTime: boolean): Date => {
  const now = new Date()
  if (mode === 'past') return new Date(now.getFullYear() - PAST_INITIAL_AGE, 5, 15)
  if (!isTime) return new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const step = MINUTE_STEP * 60000
  return new Date(Math.ceil((now.getTime() + 3600000) / step) * step)
}

const isAllowed = (parts: Parts, key: PartKey, value: number, bounds: Bounds, isTime: boolean): boolean => {
  const p = { ...parts, [key]: value }
  const isYear = key === 'year'
  const isMonth = isYear || key === 'month'
  const isDay = isMonth || key === 'day'
  const lastMonth = isYear ? 12 : p.month
  const day = Math.min(p.day, daysInMonth(p.year, p.month))
  const low = new Date(p.year, isYear ? 0 : p.month - 1, isMonth ? 1 : day, isDay ? 0 : p.hour, key === 'minute' ? p.minute : 0)
  const high = new Date(p.year, lastMonth - 1, isMonth ? daysInMonth(p.year, lastMonth) : day, isDay ? 23 : p.hour, key === 'minute' ? p.minute : 59)
  const min = isTime ? bounds.min : new Date(bounds.min.getFullYear(), bounds.min.getMonth(), bounds.min.getDate())
  return high >= min && low <= bounds.max
}

const clipArea = (el: HTMLElement): { top: number; bottom: number } => {
  let top = 0
  let bottom = window.innerHeight
  for (let parent = el.parentElement; parent; parent = parent.parentElement) {
    if (getComputedStyle(parent).overflowY === 'visible') continue
    const rect = parent.getBoundingClientRect()
    top = Math.max(top, rect.top)
    bottom = Math.min(bottom, rect.bottom)
  }
  return { top, bottom }
}

interface Props {
  label?: string
  value?: Date
  mode: DateMode
  placeholder?: string
  error?: string
  className?: string
  required?: boolean
  disabled?: boolean
  isTime?: boolean
  onChange?: (date: Date) => void
  onClear?: () => void
}

export default function DateSelect(props: Props): React.JSX.Element {
  const { label, value, mode, placeholder, error, className, required = false, disabled = false, isTime = false, onChange, onClear } = props

  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const fieldRef = useRef<HTMLDivElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const [isUp, setIsUp] = useState<boolean>(false)
  const [parts, setParts] = useState<Parts>(toParts(value ?? initialDate(mode, isTime), isTime))

  useClickOutside({ actionRef: popupRef, triggerRef: fieldRef, isActive: isOpen, onClick: () => setIsOpen(false) })

  const bounds = dateBounds(mode, isTime)
  const selected = partsDate(parts)
  const isError = !!error || (error === '' && required && !value)
  const years = range(bounds.min.getFullYear(), bounds.max.getFullYear())
  const dateKeys: [PartKey, number[], string][] = [
    ['year', mode === 'past' ? [...years].reverse() : years, t('input.year')],
    ['month', range(1, 12), t('input.month')],
    ['day', range(1, 31), t('input.day')],
  ]
  const timeKeys: [PartKey, number[], string][] = [
    ['hour', range(0, 23), ':'],
    ['minute', range(0, 60 - MINUTE_STEP, MINUTE_STEP), ''],
  ]

  const formatDate = (date: Date): string => {
    if (locale === 'ja') return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())}` + (isTime ? ` ${pad(date.getHours())}:${pad(date.getMinutes())}` : '')
    return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', ...(isTime && { hour: '2-digit', minute: '2-digit' }) }).format(date)
  }

  const formatLong = (date: Date): string => {
    return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long', ...(isTime && { hour: '2-digit', minute: '2-digit' }) }).format(date)
  }

  const relativeText = (date: Date): string => {
    const now = new Date()
    if (mode === 'past' && !isTime) {
      const age = now.getFullYear() - date.getFullYear() - (now < new Date(now.getFullYear(), date.getMonth(), date.getDate()) ? 1 : 0)
      return t('input.age', { count: age })
    }
    if (!isTime) {
      const days = Math.round((date.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000)
      if (days === 0) return t('input.today')
      return days > 0 ? t('input.after', { text: t('input.days', { count: days }) }) : t('input.before', { text: t('input.days', { count: -days }) })
    }
    const diff = Math.round((date.getTime() - now.getTime()) / 60000)
    const total = Math.abs(diff)
    const days = Math.floor(total / 1440)
    const hours = Math.floor((total % 1440) / 60)
    const minutes = total % 60
    const items = [days > 0 && t('input.days', { count: days }), hours > 0 && t('input.hours', { count: hours }), days === 0 && t('input.minutes', { count: minutes })]
    const text = items.filter(Boolean).join(' ')
    return diff >= 0 ? t('input.after', { text }) : t('input.before', { text })
  }

  const handlePopup = (el: HTMLDivElement | null) => {
    popupRef.current = el
    if (!el || !fieldRef.current) return
    const rect = fieldRef.current.getBoundingClientRect()
    const area = clipArea(fieldRef.current)
    const below = area.bottom - rect.bottom
    const above = rect.top - area.top
    setIsUp(below < el.offsetHeight + POPUP_GAP && above > below)
  }

  const handleToggle = () => {
    if (!isOpen) setParts(toParts(clampDate(value ?? initialDate(mode, isTime), bounds), isTime))
    setIsOpen(!isOpen)
  }

  const handlePart = (key: PartKey) => (e: ChangeEvent<HTMLSelectElement>) => {
    const next = { ...parts, [key]: Number(e.target.value) }
    const date = partsDate(next)
    setParts(date ? toParts(clampDate(date, bounds), isTime) : next)
  }

  const handleDecide = () => {
    if (!selected) return
    onChange?.(selected)
    setIsOpen(false)
  }

  const handleClear = () => {
    onClear?.()
    setIsOpen(false)
  }

  const renderSelect = ([key, options, unit]: [PartKey, number[], string]) => (
    <div key={key} className={style.select_item}>
      <span className={style.select}>
        <select aria-label={key} value={parts[key]} onChange={handlePart(key)}>
          {options.map((o) => (
            <option key={o} value={o} disabled={!isAllowed(parts, key, o, bounds, isTime)}>
              {key === 'year' ? o : pad(o)}
            </option>
          ))}
        </select>
      </span>
      {unit && <span className={style.unit}>{unit}</span>}
    </div>
  )

  return (
    <div className={cx(style.box, className)}>
      {label && (
        <label htmlFor={label} className={style.label}>
          {label}
          {required && <span className={style.required}>*</span>}
        </label>
      )}
      <div ref={fieldRef} className={style.field}>
        <button id={label} type="button" disabled={disabled} onClick={handleToggle} className={cx(style.input, !value && style.placeholder, isOpen && style.active, isError && style.error)}>
          {value ? formatDate(value) : (placeholder ?? t(isTime ? 'input.datetime' : 'input.date'))}
        </button>
        <IconCalendar size="16" className={style.icon} />
        {isOpen && (
          <div ref={handlePopup} className={cx(style.popup, isTime && style.wide, isUp && style.up)}>
            <div className={style.row}>
              <div className={style.date}>{dateKeys.map(renderSelect)}</div>
              {isTime && <div className={style.time}>{timeKeys.map(renderSelect)}</div>}
            </div>
            {!selected && <p className={style.invalid}>{t('input.invalidDate', { year: parts.year, month: parts.month, day: parts.day })}</p>}
            <div className={style.footer}>
              <div className={style.summary}>
                {selected && (
                  <>
                    <span className={style.summary_date}>{formatLong(selected)}</span>
                    <span className={style.summary_sub}>{relativeText(selected)}</span>
                  </>
                )}
              </div>
              <div className={style.actions}>
                {onClear && value && (
                  <button type="button" className={style.clear} onClick={handleClear}>
                    {t('input.clear')}
                  </button>
                )}
                <button type="button" className={style.decide} disabled={!selected} onClick={handleDecide}>
                  {t('input.decide')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      {error && <p className={style.error_text}>{error}</p>}
    </div>
  )
}
