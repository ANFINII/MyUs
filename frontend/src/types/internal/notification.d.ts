import { MediaType, NotificationObjectType, NotificationType } from 'utils/constants/enum'

export interface NotificationUserOut {
  avatar: string
  ulid: string
  nickname: string
}

export interface NotificationContentOut {
  id: number
  ulid: string
  title: string
  text: string
  viewCount: number
  mediaType?: MediaType
  mediaUlid: string
  threadUlid: string
}

export interface NotificationItemOut {
  ulid: string
  sender: NotificationUserOut
  receiver: NotificationUserOut
  typeNo: number
  typeName: NotificationType
  objectType: NotificationObjectType
  contentObject: NotificationContentOut
  isConfirmed: boolean
}

export interface NotificationOut {
  count: number
  items: NotificationItemOut[]
}
