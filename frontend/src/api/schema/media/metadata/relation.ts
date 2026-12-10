import { HomeOut } from 'api/schema/media'
import { MediaType } from 'utils/constants/enum'

export interface RelationParentIn {
  mediaType: MediaType
  ulid: string
}

export interface RelationIn {
  parents: RelationParentIn[]
}

export interface RelationItemOut {
  mediaType: MediaType
  ulid: string
  title: string
}

export interface RelationParentOut {
  mediaType: MediaType
  ulid: string
  title: string
  thumbnail: string
  channelName: string
  channelAvatar: string
  publishedAt: Date
}

export interface RelationOut {
  count: number
  parents: RelationItemOut[]
}

export interface RelationChildrenOut {
  isOwner: boolean
  parent: RelationParentOut
  children: HomeOut
}
