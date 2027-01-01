import { ParsedUrlQuery, ParsedUrlQueryInput } from 'querystring'
import { SceneThumbnail } from 'types/internal/media/common'
import { getStorage, saveStorage } from 'utils/functions/common'

const RESUME_KEY = 'video_resume'
const RESUME_MAX_COUNT = 50
const SCENE_MAX_COUNT = 100
const SCENE_COLUMNS = 10
const SCENE_WIDTH = 160
const SCENE_HEIGHT = 90
const MASTER_SUFFIX = '_master.m3u8'

const readResumeTimes = (): Record<string, number> => {
  try {
    const parsed: unknown = JSON.parse(getStorage(RESUME_KEY) ?? '{}')
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, number>) : {}
  } catch {
    return {}
  }
}

const writeResumeTimes = (times: Record<string, number>): void => saveStorage(RESUME_KEY, JSON.stringify(times))

export const getResumeTime = (ulid: string): number => {
  const time = readResumeTimes()[ulid]
  return typeof time === 'number' && Number.isFinite(time) ? time : 0
}

export const saveResumeTime = (ulid: string, time: number): void => {
  const times = readResumeTimes()
  delete times[ulid]
  times[ulid] = Math.floor(time)
  const ulids = Object.keys(times)
  ulids.slice(0, Math.max(0, ulids.length - RESUME_MAX_COUNT)).forEach((key) => delete times[key])
  writeResumeTimes(times)
}

export const clearResumeTime = (ulid: string): void => {
  const times = readResumeTimes()
  delete times[ulid]
  writeResumeTimes(times)
}

export const sceneUrl = (video: string): string => (video.endsWith(MASTER_SUFFIX) ? video.slice(0, -MASTER_SUFFIX.length) + '_scene.jpg' : '')

export const videoPath = (ulid: string, query: ParsedUrlQueryInput = {}): string => {
  const params = new URLSearchParams()
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null) params.append(key, String(value))
  })
  const search = params.toString()
  return `/media/video/${ulid}${search ? `?${search}` : ''}`
}

export const shortQuery = (query: ParsedUrlQuery): ParsedUrlQueryInput => {
  const { search, sort, period, category, subscribed, limited, page } = query
  return { search, sort, period, category, subscribed, limited, page }
}

export const playShort = async (media: HTMLVideoElement, onMute: (isMuted: boolean) => void): Promise<void> => {
  try {
    await media.play()
  } catch (error) {
    if (!(error instanceof DOMException) || error.name !== 'NotAllowedError') return
    media.muted = true
    onMute(true)
    await media.play().catch(() => undefined)
  }
}

const sceneInterval = (duration: number): number => Math.max(1, Math.ceil(duration / SCENE_MAX_COUNT))

const sceneCount = (duration: number): number => Math.min(SCENE_MAX_COUNT, Math.ceil(duration / sceneInterval(duration)))

export const sceneThumbnails = (scene: string, duration: number): SceneThumbnail[] => {
  if (scene === '' || duration <= 0) return []
  const interval = sceneInterval(duration)
  return Array.from({ length: sceneCount(duration) }, (_, index) => ({
    url: scene,
    startTime: index * interval,
    endTime: (index + 1) * interval,
    width: SCENE_WIDTH,
    height: SCENE_HEIGHT,
    coords: { x: (index % SCENE_COLUMNS) * SCENE_WIDTH, y: Math.floor(index / SCENE_COLUMNS) * SCENE_HEIGHT },
  }))
}
