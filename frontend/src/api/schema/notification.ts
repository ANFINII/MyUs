import { MediaType, NotificationObjectType, NotificationType } from 'utils/constants/enum'

export interface NotificationIn {
  ulid: string
}

export interface NotificationUserOut {
  ulid: string
  avatar: string
  nickname: string
}

export interface NotificationContentOut {
  id: number
  ulid: string
  mediaType?: MediaType
  mediaUlid: string
  threadUlid: string
  title: string
  parentTitle: string
  text: string
  viewCount: number
}

export interface NotificationItemOut {
  ulid: string
  objectType: NotificationObjectType
  typeNo: number
  typeName: NotificationType
  isConfirmed: boolean
  sender: NotificationUserOut
  receiver: NotificationUserOut
  contentObject: NotificationContentOut
}

export interface NotificationOut {
  count: number
  items: NotificationItemOut[]
}
