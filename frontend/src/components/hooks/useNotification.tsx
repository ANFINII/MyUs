import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { putNotification } from 'api/internal/user'
import { NotificationItemOut, NotificationOut } from 'api/schema/user/notification'
import { FetchError } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'

interface OutProps {
  updateNotifications: (update: (prev: NotificationOut) => NotificationOut) => void
  handleNotification: (notification: NotificationItemOut) => Promise<void>
}

export function useNotification(): OutProps {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { handleToast } = useToast()

  const updateNotifications = (update: (prev: NotificationOut) => NotificationOut): void => {
    queryClient.setQueryData<NotificationOut>(queryKeys.notification, (prev) => prev && update(prev))
  }

  const handleNotification = async (notification: NotificationItemOut) => {
    const { ulid, isConfirmed, sender, contentObject } = notification
    const { mediaType, mediaUlid, threadUlid } = contentObject
    if (!mediaType && threadUlid) router.push(`/quip/${threadUlid}`)
    else if (!mediaType) router.push(`/userpage/${sender.ulid}`)
    else if (threadUlid) router.push(`/media/${mediaPathMap[mediaType]}/${mediaUlid}/thread/${threadUlid}`)
    else router.push(`/media/${mediaPathMap[mediaType]}/${mediaUlid}`)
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

  return { updateNotifications, handleNotification }
}
