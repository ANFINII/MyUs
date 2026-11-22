export const previewUrl = (file: File, prevUrl?: string): string => {
  if (prevUrl) URL.revokeObjectURL(prevUrl)
  return URL.createObjectURL(file)
}

export const formatFileSize = (size: number): string => {
  if (size < 1024 * 1024) return `${Math.ceil(size / 1024)} KB`
  return `${(size / 1024 / 1024).toFixed(1)} MB`
}

export const downloadUrl = (url: string): void => {
  const link = document.createElement('a')
  link.href = url
  link.click()
}
