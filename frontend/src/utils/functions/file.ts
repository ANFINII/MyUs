export const previewUrl = (file: File, prevUrl?: string): string => {
  if (prevUrl) URL.revokeObjectURL(prevUrl)
  return URL.createObjectURL(file)
}

export const downloadUrl = (url: string): void => {
  const link = document.createElement('a')
  link.href = url
  link.click()
}
