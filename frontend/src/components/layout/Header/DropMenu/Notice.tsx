import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { putNotification, deleteNotification } from 'api/internal/user'
import { NotificationItemOut, NotificationOut } from 'api/schema/user/notification'
import { FetchError, NotificationType } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import cx from 'utils/functions/cx'
import { formatCount } from 'utils/functions/media/common'
import { formatPrice } from 'utils/functions/price'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import AvatarLink from 'components/parts/Avatar/Link'
import ButtonTrash from 'components/parts/Button/Trash'
import IconBell from 'components/parts/Icon/Bell'
import IconCircle from 'components/parts/Icon/Circle'
import NavItem from 'components/parts/NavItem'
import style from './DropMenu.module.scss'

interface Props {
  open: boolean
  notifications?: NotificationOut
  onClose: () => void
}

const mediaObjs = [NotificationType.Video, NotificationType.Audio, NotificationType.Blog, NotificationType.Comic, NotificationType.Picture, NotificationType.Chat]

export default function DropMenuNotice(props: Props): React.JSX.Element {
  const { open, notifications, onClose } = props

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const { handleToast } = useToast()

  const updateNotifications = (update: (prev: NotificationOut) => NotificationOut): void => {
    queryClient.setQueryData<NotificationOut>(queryKeys.notification, (prev) => prev && update(prev))
  }

  const handleRouter = (url: string) => {
    router.push(url)
    onClose()
  }

  const readNotification = (viewCount: number, title: string) => {
    const thresholds = [10000, 100000, 1000000, 10000000, 100000000, 1000000000]
    const threshold = thresholds.findLast((limit) => viewCount >= limit)
    if (threshold === undefined) return undefined
    const count = formatCount(threshold)
    const message = t('noticeMenu.views', { title, count })
    return (
      <div className={style.content} title={message}>
        {message}
      </div>
    )
  }

  const handleClick = (notification: NotificationItemOut) => async () => {
    const { ulid, isConfirmed, sender, contentObject } = notification
    const { mediaType, mediaUlid, threadUlid } = contentObject
    if (!mediaType && threadUlid) handleRouter(`/quip/${threadUlid}`)
    else if (!mediaType) handleRouter(`/userpage/${sender.ulid}`)
    else if (threadUlid) handleRouter(`/media/${mediaPathMap[mediaType]}/${mediaUlid}/thread/${threadUlid}`)
    else handleRouter(`/media/${mediaPathMap[mediaType]}/${mediaUlid}`)
    const ret = await putNotification({ ulid })
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    updateNotifications((prev) => ({
      count: isConfirmed ? prev.count : prev.count - 1,
      items: prev.items.map((n) => (n.ulid === ulid ? { ...n, isConfirmed: true } : n)),
    }))
  }

  const handleDelete = (notification: NotificationItemOut) => async (e: React.MouseEvent) => {
    const { ulid, isConfirmed } = notification
    e.stopPropagation()
    const ret = await deleteNotification({ ulid })
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Delete), true)
      return
    }
    updateNotifications((prev) => ({
      count: isConfirmed ? prev.count : prev.count - 1,
      items: prev.items.filter((n) => n.ulid !== ulid),
    }))
  }

  return (
    <nav className={cx(style.drop_menu, style.drop_menu_notice, open && style.active)}>
      <ul>
        <NavItem label={t('setting.notification.title')} icon={<IconBell size="1.5em" />} className={style.item} onClick={() => handleRouter('/setting/notification')} />
        {notifications?.items?.map((notification) => {
          const { ulid, typeName, isConfirmed, sender, contentObject } = notification
          const { avatar, nickname } = sender
          const { title, childTitle, text, viewCount, price } = contentObject
          const priceText = price ? formatPrice(price.amount, price.currency, i18n.language) : ''
          return (
            <NavItem key={ulid}>
              <div className={style.notice_item}>
                <div className={style.avatar}>
                  <AvatarLink src={avatar} ulid={sender.ulid} title={nickname} size="s" />
                  <IconCircle size="6" className={isConfirmed ? style.hidden : style.circle} />
                </div>
                <div className={style.anker} onClick={handleClick(notification)}>
                  {mediaObjs.includes(typeName) && (
                    <div className={style.content} title={t('noticeMenu.post', { nickname, title })}>
                      {title}
                    </div>
                  )}
                  {typeName === NotificationType.Follow && (
                    <div className={style.content} title={t('noticeMenu.follow', { nickname })}>
                      {t('noticeMenu.follow', { nickname })}
                    </div>
                  )}
                  {typeName === NotificationType.Like && (
                    <div className={style.content} title={t('noticeMenu.like', { text, nickname })}>
                      {t('noticeMenu.like', { text, nickname })}
                    </div>
                  )}
                  {typeName === NotificationType.Repost && (
                    <div className={style.content} title={t('noticeMenu.repost', { text, nickname })}>
                      {t('noticeMenu.repost', { text, nickname })}
                    </div>
                  )}
                  {typeName === NotificationType.Reply && (
                    <div className={style.content} title={t('noticeMenu.reply', { nickname, text })}>
                      {text}
                    </div>
                  )}
                  {typeName === NotificationType.Mention && (
                    <div className={style.content} title={t('noticeMenu.mention', { nickname, text })}>
                      {text}
                    </div>
                  )}
                  {typeName === NotificationType.Views && <>{readNotification(viewCount, title)}</>}
                  {typeName === NotificationType.Relation && (
                    <div className={style.content} title={t('noticeMenu.relation', { title, childTitle })}>
                      {t('noticeMenu.relation', { title, childTitle })}
                    </div>
                  )}
                  {typeName === NotificationType.Extend && (
                    <div className={style.content} title={t('noticeMenu.extend', { title })}>
                      {t('noticeMenu.extend', { title })}
                    </div>
                  )}
                  {typeName === NotificationType.Expire && (
                    <div className={style.content} title={t('noticeMenu.expire', { title })}>
                      {t('noticeMenu.expire', { title })}
                    </div>
                  )}
                  {typeName === NotificationType.PriceUp && priceText && (
                    <div className={style.content} title={t('noticeMenu.priceUp', { title, price: priceText })}>
                      {t('noticeMenu.priceUp', { title, price: priceText })}
                    </div>
                  )}
                  {typeName === NotificationType.PriceDown && priceText && (
                    <div className={style.content} title={t('noticeMenu.priceDown', { title, price: priceText })}>
                      {t('noticeMenu.priceDown', { title, price: priceText })}
                    </div>
                  )}
                </div>
                <ButtonTrash title={t('action.delete')} size="s" className={style.close} onClick={handleDelete(notification)} />
              </div>
            </NavItem>
          )
        })}
      </ul>
    </nav>
  )
}
