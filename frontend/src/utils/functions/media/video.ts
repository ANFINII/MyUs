const RESUME_KEY = 'video_resume'
const RESUME_MAX_COUNT = 50

const readResumeTimes = (): Record<string, number> => {
  try {
    const value = localStorage.getItem(RESUME_KEY)
    if (value === null) return {}
    const parsed: unknown = JSON.parse(value)
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, number>) : {}
  } catch {
    return {}
  }
}

const writeResumeTimes = (times: Record<string, number>): void => {
  try {
    localStorage.setItem(RESUME_KEY, JSON.stringify(times))
  } catch {
    return
  }
}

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
