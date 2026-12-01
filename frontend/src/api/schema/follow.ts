export interface FollowIn {
  ulid: string
  isFollow: boolean
}

export interface FollowOut {
  isFollow: boolean
  followerCount: number
}

export interface FollowUserOut {
  avatar: string
  ulid: string
  nickname: string
  bio: string
  followerCount: number
  followeeCount: number
}
