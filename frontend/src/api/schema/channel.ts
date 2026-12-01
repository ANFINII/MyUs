export interface ChannelIn {
  name: string
  avatarFile?: File
  description: string
}

export interface ChannelOut {
  ulid: string
  avatar: string
  name: string
  description: string
  isDefault: boolean
  subscriberCount: number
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
