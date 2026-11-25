export const previewUrl = (file: File, prevUrl?: string): string => {
  if (prevUrl) URL.revokeObjectURL(prevUrl)
  return URL.createObjectURL(file)
}

export const downloadUrl = (url: string): void => {
  const link = document.createElement('a')
  link.href = url
  link.click()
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
