import { MediaType } from 'utils/constants/enum'

export interface Hashtag {
  ulid: string
  name: string
}

export interface MediaHashtagsUpdateIn {
  mediaType: MediaType
  mediaUlid: string
  hashtags: Hashtag[]
}
