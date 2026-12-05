export interface ChannelIn {
  name: string
  description: string
  avatarFile?: File
}

export interface ChannelArchiveIn {
  isArchived: boolean
}

export interface ChannelOwnerOut {
  ulid: string
  nickname: string
  avatar: string
}

export interface ChannelOut {
  ulid: string
  avatar: string
  name: string
  description: string
  subscriberCount: number
  isDefault: boolean
  archivedAt?: string
  createdAt: Date
  owner: ChannelOwnerOut
}

export interface ChannelCreateOut {
  ulid: string
}
