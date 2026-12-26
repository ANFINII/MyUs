import { LiveStatus, LiveStopReason } from 'utils/constants/enum'

export interface LiveCreateIn {
  channelUlid: string
  categoryUlid: string
  title: string
  content: string
  isLimited: boolean
  isPublished: boolean
  publishedAt: Date
  startsAt: Date
  thumbnail?: File
}

export interface LiveConfigOut {
  isEnabled: boolean
}

export interface LiveOwnerOut {
  status: LiveStatus
  stopReason: LiveStopReason
  startsAt: Date
  ingestUrl: string
  streamKey: string
  broadcastSeconds: number
  broadcastSecondsMax: number
  viewerSeconds: number
  viewerSecondsMax: number
}

export interface LivePlaybackOut {
  status: LiveStatus
  startsAt: Date
  viewerCount: number
  url: string
}
