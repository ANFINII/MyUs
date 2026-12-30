import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { QuipBookmarkOut, QuipCreateIn, QuipHashtagTrendOut, QuipListIn, QuipNoteIn, QuipOut, QuipPinOut, QuipRepostOut, QuipTimelineIn, QuipUpdateIn } from 'api/schema/quip'
import { apiQuip, apiQuipBookmark, apiQuipBookmarks, apiQuipHashtagTrend, apiQuipNote, apiQuipNotes, apiQuipPin, apiQuipRepost, apiQuips, apiQuipTimeline, apiQuipTrend } from 'api/uri'
import { QuipTab } from 'utils/constants/enum'
import { assertUnexpected } from 'utils/functions/common'
import { camelSnake } from 'utils/functions/convert'

export const postQuip = async (request: QuipCreateIn): Promise<ApiOut<QuipOut>> => {
  return await apiOut(apiClient('form').post(apiQuips, camelSnake(request)))
}

export const getQuipTimeline = async (params: QuipTimelineIn): Promise<ApiOut<QuipOut[]>> => {
  return await apiOut(apiClient('json').get(apiQuipTimeline, { params }))
}

export const getQuipTrend = async (params: QuipTimelineIn): Promise<ApiOut<QuipOut[]>> => {
  return await apiOut(apiClient('json').get(apiQuipTrend, { params }))
}

export const getQuipBookmarks = async (params: QuipTimelineIn): Promise<ApiOut<QuipOut[]>> => {
  return await apiOut(apiClient('json').get(apiQuipBookmarks, { params }))
}

export const getQuipHashtagTrend = async (): Promise<ApiOut<QuipHashtagTrendOut[]>> => {
  return await apiOut(apiClient('json').get(apiQuipHashtagTrend))
}

export const getQuips = async (params: QuipListIn): Promise<ApiOut<QuipOut[]>> => {
  return await apiOut(apiClient('json').get(apiQuips, { params }))
}

export const getQuip = async (ulid: string): Promise<ApiOut<QuipOut>> => {
  return await apiOut(apiClient('json').get(apiQuip(ulid)))
}

export const putQuip = async (ulid: string, request: QuipUpdateIn): Promise<ApiOut<QuipOut>> => {
  return await apiOut(apiClient('json').put(apiQuip(ulid), request))
}

export const deleteQuip = async (ulid: string): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').delete(apiQuip(ulid)))
}

export const postQuipNote = async (ulid: string, request: QuipNoteIn): Promise<ApiOut<QuipOut>> => {
  return await apiOut(apiClient('json').post(apiQuipNotes(ulid), request))
}

export const putQuipNote = async (ulid: string, noteUlid: string, request: QuipNoteIn): Promise<ApiOut<QuipOut>> => {
  return await apiOut(apiClient('json').put(apiQuipNote(ulid, noteUlid), request))
}

export const deleteQuipNote = async (ulid: string, noteUlid: string): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').delete(apiQuipNote(ulid, noteUlid)))
}

export const postQuipRepost = async (ulid: string): Promise<ApiOut<QuipRepostOut>> => {
  return await apiOut(apiClient('json').post(apiQuipRepost(ulid)))
}

export const postQuipBookmark = async (ulid: string): Promise<ApiOut<QuipBookmarkOut>> => {
  return await apiOut(apiClient('json').post(apiQuipBookmark(ulid)))
}

export const postQuipPin = async (ulid: string): Promise<ApiOut<QuipPinOut>> => {
  return await apiOut(apiClient('json').post(apiQuipPin(ulid)))
}

export const getQuipsByTab = async (tab: QuipTab, params: QuipTimelineIn): Promise<ApiOut<QuipOut[]>> => {
  switch (tab) {
    case QuipTab.Follow:
      return await getQuipTimeline(params)
    case QuipTab.Trend:
      return await getQuipTrend(params)
    case QuipTab.New:
      return await getQuips(params)
    case QuipTab.Bookmark:
      return await getQuipBookmarks(params)
    default:
      return assertUnexpected(tab)
  }
}
