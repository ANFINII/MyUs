export const previewUrl = (file: File, prevUrl?: string): string => {
  if (prevUrl) URL.revokeObjectURL(prevUrl)
  return URL.createObjectURL(file)
}

export const downloadUrl = (url: string): void => {
  const link = document.createElement('a')
  link.href = url
  link.click()
}

const DOWNLOAD_INTERVAL_MS = 500

export const downloadUrls = (urls: string[]): void => {
  urls.forEach((url, i) => setTimeout(() => downloadUrl(url), i * DOWNLOAD_INTERVAL_MS))
}

export const downloadCsv = (filename: string, rows: string[][]): void => {
  const text = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF' + text], { type: 'text/csv' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export const videoDuration = (file: File): Promise<number> =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url)
      resolve(video.duration)
    }
    video.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(0)
    }
    video.src = url
  })
