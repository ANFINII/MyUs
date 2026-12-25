import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from 'lib/query/keys'
import { getNotifications } from 'api/internal/user'
import { NotificationItemOut, NotificationOut } from 'api/schema/user/notification'
import { NotificationSound, NotificationObjectType, NotificationType, WsCommand } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { playSoundOnce } from 'utils/functions/media/chat'
import { useNotification } from 'components/hooks/useNotification'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'
import { useWebSocket } from 'components/hooks/useWebSocket'
import Avatar from 'components/parts/Avatar'
import ButtonClose from 'components/parts/Button/Close'
import style from './NoticeToast.module.scss'

const TOAST_MS = 5000

interface NotificationEvent {
  command: WsCommand.CreateNotification
  message: { ulid: string }
}

export default function NoticeToast(): React.JSX.Element {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { user } = useUser()
  const { handleNotification } = useNotification()
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const [notification, setNotification] = useState<NotificationItemOut>()

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const isMessage = (item: NotificationItemOut): boolean => item.objectType === NotificationObjectType.Message

  const isSoundPlay = (item: NotificationItemOut): boolean => {
    if (user.sound === NotificationSound.Mention) return item.typeName === NotificationType.Mention || (isMessage(item) && item.contentObject.text.includes(`@${user.nickname}`))
    return user.sound !== NotificationSound.Off
  }

  const fetchNotifications = async (): Promise<NotificationOut | undefined> => {
    const ret = await getNotifications()
    if (ret.isErr()) return undefined
    queryClient.setQueryData<NotificationOut>(queryKeys.notification, ret.value)
    return ret.value
  }

  const handleClose = () => setIsOpen(false)

  const handleClick = () => {
    if (notification) handleNotification(notification)
    handleClose()
  }

  const handleMessage = async (data: NotificationEvent) => {
    const notifications = await fetchNotifications()
    const item = notifications?.items.find((n) => n.ulid === data.message.ulid)
    if (!item) return
    if (isSoundPlay(item)) playSoundOnce(isMessage(item) ? item.contentObject.ulid : item.ulid)
    if (!isMessage(item)) return
    if (router.pathname.startsWith(`/media/chat/${item.contentObject.mediaUlid}`)) return
    setNotification(item)
    setIsOpen(true)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(handleClose, TOAST_MS)
  }

  useWebSocket<NotificationEvent>({ path: user.isActive ? '/ws/notification' : undefined, onMessage: handleMessage, onReconnect: fetchNotifications })

  if (!notification || !user.isActive) return <></>

  const { typeName, sender, contentObject } = notification
  const key = typeName === NotificationType.Mention ? 'noticeMenu.mention' : 'noticeMenu.reply'

  return (
    <div role="status" className={cx(style.notice_toast, isOpen && style.active)}>
      <button type="button" className={style.content} onClick={handleClick}>
        <Avatar src={sender.avatar} title={sender.nickname} size="32" />
        <span className={style.text}>{t(key, { nickname: sender.nickname, text: contentObject.text })}</span>
      </button>
      <ButtonClose title={t('action.close')} className={style.close} onClick={handleClose} />
    </div>
  )
}
