import { HomeOut } from 'api/schema/media'
import { MediaType } from 'utils/constants/enum'

export interface RelationParentIn {
  mediaType: MediaType
  ulid: string
}

export interface RelationIn {
  parents: RelationParentIn[]
}

export interface RelationOut {
  count: number
  parents: RelationItemOut[]
}

export interface RelationItemOut {
  mediaType: MediaType
  ulid: string
  title: string
}

export interface RelationChildrenOut {
  isOwner: boolean
  parent: RelationItemOut
  children: HomeOut
}
