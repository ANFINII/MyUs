export interface Channel {
  ulid: string
  ownerUlid: string
  avatar: string
  name: string
  description: string
  subscriberCount: number
  isDefault: boolean
}

export interface ChannelIn {
  name: string
  avatarFile?: File
  description: string
}

export interface ChannelCreateOut {
  ulid: string
}

export interface SubscribeIn {
  channelUlid: string
  isSubscribe: boolean
}

export interface SubscribeOut {
  isSubscribe: boolean
  subscriberCount: number
}
