import { MediaType } from 'utils/constants/enum'

export interface HashtagIn {
  ulid: string
  name: string
}

export interface HashtagOut {
  ulid: string
  name: string
}

export interface MediaHashtagsIn {
  mediaType: MediaType
  mediaUlid: string
  hashtags: HashtagIn[]
}
