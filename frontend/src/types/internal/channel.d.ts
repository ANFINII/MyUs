export interface Channel {
  ulid: string
  ownerUlid: string
  avatar: string
  name: string
  isDefault: boolean
  description: string
  subscriberCount: number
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
