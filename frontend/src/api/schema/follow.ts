export interface FollowIn {
  ulid: string
  isFollow: boolean
}

export interface FollowUserOut {
  ulid: string
  avatar: string
  nickname: string
  bio: string
  followerCount: number
  followeeCount: number
}

export interface FollowOut {
  followerCount: number
  isFollow: boolean
}
