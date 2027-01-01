import { FollowSort } from 'utils/constants/enum'

export interface FollowIn {
  ulid: string
  isFollow: boolean
}

export interface FollowSearchIn {
  search?: string
  sort: FollowSort
  limit: number
  offset: number
  isMutual?: boolean
}

export interface FollowUserOut {
  ulid: string
  avatar: string
  nickname: string
  bio: string
  followerCount: number
  followeeCount: number
}

export interface FollowListOut {
  total: number
  items: FollowUserOut[]
}

export interface FollowOut {
  followerCount: number
  isFollow: boolean
}
