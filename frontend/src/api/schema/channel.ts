export interface ChannelIn {
  name: string
  description: string
  avatarFile?: File
}

export interface ChannelOut {
  ulid: string
  avatar: string
  name: string
  description: string
  subscriberCount: number
  isDefault: boolean
  owner: ChannelOwnerOut
}

export interface ChannelOwnerOut {
  ulid: string
  nickname: string
  avatar: string
}

export interface ChannelCreateOut {
  ulid: string
}
