import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChatDetailOut } from 'api/schema/media'
import { NotificationSound } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { daysUntil } from 'utils/functions/datetime'
import { useClickOutside } from 'components/hooks/useClickOutside'
import { useDatetime } from 'components/hooks/useDatetime'
import { useUser } from 'components/hooks/useUser'
import ActionList from 'components/parts/Action/List'
import IconBell from 'components/parts/Icon/Bell'
import IconClock from 'components/parts/Icon/Clock'
import IconInfo from 'components/parts/Icon/Info'
import IconResize from 'components/parts/Icon/Resize'
import IconSound from 'components/parts/Icon/Sound'
import style from './SectionHeader.module.scss'

interface Props {
  detail: ChatDetailOut
  onDrawer: () => void
  onContent: () => void
  onSound: (sound: NotificationSound) => void
}

export default function SectionHeader(props: Props): React.JSX.Element {
  const { detail, onDrawer, onContent, onSound } = props

  const { t } = useTranslation()
  const { user } = useUser()
  const { formatDatetime, formatNumericDate } = useDatetime()
  const soundRef = useRef<HTMLButtonElement>(null)
  const clockRef = useRef<HTMLButtonElement>(null)
  const periodRef = useRef<HTMLDivElement>(null)
  const [isMenu, setIsMenu] = useState<boolean>(false)
  const [isPeriod, setIsPeriod] = useState<boolean>(false)
  useClickOutside({ actionRef: periodRef, triggerRef: clockRef, isActive: isPeriod, onClick: () => setIsPeriod(false) })

  const { endsOn, expiresAt } = detail
  const { sound } = user
  const days = endsOn ? daysUntil(endsOn) : -1
  const isUrgent = days <= 3

  const handleMenu = () => setIsMenu(!isMenu)
  const handlePeriod = () => setIsPeriod(!isPeriod)

  const soundItems = [
    { icon: <IconSound size="16" type="off" />, label: t('message.soundOff'), isActive: sound === NotificationSound.Off, onClick: () => onSound(NotificationSound.Off) },
    { icon: <span>@</span>, label: t('message.soundMention'), isActive: sound === NotificationSound.Mention, onClick: () => onSound(NotificationSound.Mention) },
    { icon: <IconBell size="16" />, label: t('message.soundNotification'), isActive: sound === NotificationSound.Notification, onClick: () => onSound(NotificationSound.Notification) },
    { icon: <IconSound size="16" />, label: t('message.soundAll'), isActive: sound === NotificationSound.All, onClick: () => onSound(NotificationSound.All) },
  ]

  return (
    <div className={style.chat_section_header}>
      <button type="button" className={style.drawer} title={t('message.chatList')} onClick={onDrawer}>
        <IconResize size="16" />
      </button>
      <h1 title={detail.title}>{detail.title}</h1>
      {user.isActive && (
        <div className={style.sound}>
          <button ref={soundRef} type="button" className={style.button} title={t('message.sound')} onClick={handleMenu}>
            <IconSound size="20" type={sound === NotificationSound.Off ? 'off' : 'on'} />
          </button>
          <div className={style.sound_list}>
            <ActionList open={isMenu} onClose={handleMenu} size="l" triggerRef={soundRef} items={soundItems} />
          </div>
        </div>
      )}
      {endsOn && days >= 0 && (
        <div className={style.period}>
          <button ref={clockRef} type="button" className={cx(style.button, isUrgent && style.urgent)} title={t('message.endsOn', { date: formatNumericDate(endsOn) })} onClick={handlePeriod}>
            <IconClock size="20" />
          </button>
          {isPeriod && (
            <div ref={periodRef} className={style.period_list}>
              <b className={cx(isUrgent && style.urgent)}>{days === 0 ? t('message.lastDay') : t('message.daysLeft', { count: days })}</b>
              <span>{t('message.endsOn', { date: formatNumericDate(endsOn) })}</span>
              {expiresAt && <span>{t('message.expiresAt', { datetime: formatDatetime(expiresAt) })}</span>}
            </div>
          )}
        </div>
      )}
      <button type="button" className={style.button} title={t('message.detail')} onClick={onContent}>
        <IconInfo size="20" />
      </button>
    </div>
  )
}
