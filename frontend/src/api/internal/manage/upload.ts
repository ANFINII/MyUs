import { err, ok } from 'neverthrow'
import { LARGE_UPLOAD_TIMEOUT_MS, apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { UploadPartIn, VideoUploadCompleteIn, VideoUploadCreateIn, VideoUploadPartIn } from 'types/internal/media/input'
import { VideoUploadOut, VideoUploadPartOut } from 'types/internal/media/output'
import { apiVideoUpload, apiVideoUploadComplete, apiVideoUploadPart } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

const PART_URL_COUNT = 10
const PARALLEL_COUNT = 3
const UPLOAD_FAILED = 'error.uploadFailed'

export const postVideoUpload = async (request: VideoUploadCreateIn): Promise<ApiOut<VideoUploadOut>> => {
  return await apiOut(apiClient('json').post(apiVideoUpload, camelSnake(request)))
}

export const postVideoUploadPart = async (request: VideoUploadPartIn): Promise<ApiOut<VideoUploadPartOut>> => {
  return await apiOut(apiClient('json').post(apiVideoUploadPart, camelSnake(request)))
}

export const postVideoUploadComplete = async (request: VideoUploadCompleteIn): Promise<ApiOut<null>> => {
  return await apiOut(apiClient('json', LARGE_UPLOAD_TIMEOUT_MS).post(apiVideoUploadComplete, camelSnake(request)))
}

const putPart = (url: string, body: Blob, onProgress: (loaded: number) => void): Promise<string> => {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.upload.onprogress = (e) => onProgress(e.loaded)
    xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300 ? (xhr.getResponseHeader('ETag') ?? '') : '')
    xhr.onerror = () => resolve('')
    xhr.send(body)
  })
}

export const uploadVideo = async (file: File, channelUlid: string, onProgress: (percent: number) => void): Promise<ApiOut<string>> => {
  const startRet = await postVideoUpload({ channelUlid, filename: file.name, contentType: file.type, size: file.size })
  if (startRet.isErr()) return err(startRet.error)

  const { token, partSize, partCount } = startRet.value
  const loaded = new Array<number>(partCount).fill(0)
  const parts: UploadPartIn[] = []
  const handleLoaded = (index: number) => (value: number) => {
    loaded[index] = value
    onProgress(Math.floor((loaded.reduce((sum, n) => sum + n, 0) / file.size) * 100))
  }

  for (let start = 1; start <= partCount; start += PART_URL_COUNT) {
    const partNumbers = Array.from({ length: Math.min(PART_URL_COUNT, partCount - start + 1) }, (_, i) => start + i)
    const urlRet = await postVideoUploadPart({ token, partNumbers })
    if (urlRet.isErr()) return err(urlRet.error)

    const { urls } = urlRet.value
    for (let i = 0; i < partNumbers.length; i += PARALLEL_COUNT) {
      const batch = partNumbers.slice(i, i + PARALLEL_COUNT)
      const etags = await Promise.all(
        batch.map((partNumber, j) => {
          const index = partNumber - 1
          return putPart(urls[i + j] ?? '', file.slice(index * partSize, (index + 1) * partSize), handleLoaded(index))
        }),
      )
      if (etags.some((etag) => etag === '')) return err({ status: 500, message: UPLOAD_FAILED })
      batch.forEach((partNumber, j) => parts.push({ partNumber, etag: etags[j] ?? '' }))
    }
  }

  const completeRet = await postVideoUploadComplete({ token, parts })
  if (completeRet.isErr()) return err(completeRet.error)

  return ok(token)
}
