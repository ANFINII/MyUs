import DOMPurify from 'isomorphic-dompurify'

export const EMBEDDED_IMAGE = 'img[src^="data:image/"]'
const EXTERNAL_LINK = 'a[href^="http://"], a[href^="https://"]'
const FORBID_TAGS = ['style', 'form', 'input', 'textarea', 'select', 'dialog', 'picture', 'source', 'video', 'audio', 'track', 'image', 'feimage']
const FORBID_ATTR = ['srcset', 'poster', 'background', 'stroke', 'filter', 'mask', 'clip-path', 'marker-start', 'marker-mid', 'marker-end']
const EXTERNAL_IMAGE = `img:not(${EMBEDDED_IMAGE})`
const UNSAFE_FILL = '[fill]:not([fill="currentColor"])'
const ALLOWED_STYLES = ['color', 'background-color', 'text-align', 'text-decoration-style', 'text-decoration-color', '--line-color']

const removeStyles = (element: HTMLElement): void => {
  const styles = ALLOWED_STYLES.map((name) => ({ name, value: element.style.getPropertyValue(name) })).filter(({ value }) => value)
  element.removeAttribute('style')
  styles.forEach(({ name, value }) => element.style.setProperty(name, value))
}

export const sanitizeHtml = (html: string, isSponsored: boolean = false): string => {
  const fragment = DOMPurify.sanitize(html, { RETURN_DOM_FRAGMENT: true, FORBID_TAGS, FORBID_ATTR })
  if (!fragment) return ''
  fragment.querySelectorAll(EXTERNAL_IMAGE).forEach((image) => image.remove())
  fragment.querySelectorAll(UNSAFE_FILL).forEach((element) => element.removeAttribute('fill'))
  fragment.querySelectorAll<HTMLElement>('[style]').forEach(removeStyles)
  fragment.querySelectorAll(EXTERNAL_LINK).forEach((link) => {
    link.setAttribute('target', '_blank')
    link.setAttribute('rel', isSponsored ? 'sponsored noopener noreferrer nofollow' : 'noopener noreferrer nofollow')
  })
  const container = document.createElement('div')
  container.appendChild(fragment)
  return container.innerHTML
}
