export interface ChannelOwner {
  ulid: string
  nickname: string
  avatar: string
}

export interface Channel {
  ulid: string
  avatar: string
  name: string
  description: string
  isDefault: boolean
  subscriberCount: number
  owner: ChannelOwner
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
