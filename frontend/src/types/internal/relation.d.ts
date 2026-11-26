import { MediaHome } from 'types/internal/media/output'
import { MediaType } from 'utils/constants/enum'

export interface RelationParentIn {
  mediaType: MediaType
  ulid: string
}

export interface RelationIn {
  parents: RelationParentIn[]
}

export interface RelationItem {
  mediaType: MediaType
  ulid: string
  title: string
}

export interface Relation {
  count: number
  parents: RelationItem[]
}

export interface RelationChildren {
  isOwner: boolean
  parent: RelationItem
  children: MediaHome
}
