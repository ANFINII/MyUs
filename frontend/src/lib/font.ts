export const applyFont = (): void => {
  const link = document.querySelector<HTMLLinkElement>('link[data-font]')
  if (!link) return
  const handleLoad = () => link.setAttribute('media', 'all')
  if (link.sheet) handleLoad()
  else link.addEventListener('load', handleLoad, { once: true })
}
