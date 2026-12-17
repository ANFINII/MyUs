import { useState } from 'react'
import { err, ok } from 'neverthrow'
import { ApiOut } from 'lib/error'
import { postVideoUpload, postVideoUploadPart, putVideoUploadPart } from 'api/internal/media/upload'

const PART_URL_COUNT = 10
const PARALLEL_COUNT = 3

interface OutProps {
  isUploading: boolean
  percent: number
  handleUpload: (file: File, channelUlid: string) => Promise<ApiOut<string>>
}

export function useVideoUpload(): OutProps {
  const [isUploading, setIsUploading] = useState<boolean>(false)
  const [percent, setPercent] = useState<number>(0)

  const upload = async (file: File, channelUlid: string): Promise<ApiOut<string>> => {
    const startRet = await postVideoUpload({ channelUlid, filename: file.name, contentType: file.type, size: file.size })
    if (startRet.isErr()) return err(startRet.error)

    const { token, partSize, partCount } = startRet.value
    const loaded = new Array<number>(partCount).fill(0)

    const handleLoaded = (index: number) => (value: number) => {
      loaded[index] = value
      setPercent(Math.floor((loaded.reduce((sum, n) => sum + n, 0) / file.size) * 100))
    }

    for (let start = 1; start <= partCount; start += PART_URL_COUNT) {
      const partNumbers = Array.from({ length: Math.min(PART_URL_COUNT, partCount - start + 1) }, (_, i) => start + i)
      const urlRet = await postVideoUploadPart({ token, partNumbers })
      if (urlRet.isErr()) return err(urlRet.error)

      const { urls } = urlRet.value
      for (let i = 0; i < partNumbers.length; i += PARALLEL_COUNT) {
        const batch = partNumbers.slice(i, i + PARALLEL_COUNT)

        const rets = await Promise.all(
          batch.map((partNumber, j) => {
            const index = partNumber - 1
            return putVideoUploadPart(urls[i + j] ?? '', file.slice(index * partSize, (index + 1) * partSize), handleLoaded(index))
          }),
        )

        for (const ret of rets) {
          if (ret.isErr()) return err(ret.error)
        }
      }
    }

    return ok(token)
  }

  const handleBeforeUnload = (e: BeforeUnloadEvent) => {
    e.preventDefault()
  }

  const handleUpload = async (file: File, channelUlid: string) => {
    setPercent(0)
    setIsUploading(true)
    window.addEventListener('beforeunload', handleBeforeUnload)
    try {
      return await upload(file, channelUlid)
    } finally {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      setIsUploading(false)
    }
  }

  return { isUploading, percent, handleUpload }
}
