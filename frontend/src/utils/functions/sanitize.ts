import DOMPurify from 'isomorphic-dompurify'

const EXTERNAL_LINK = 'a[href^="http://"], a[href^="https://"]'
const FORBID_TAGS = ['style', 'form', 'input', 'textarea', 'select', 'dialog']
const ALLOWED_STYLES = ['color', 'background-color', 'text-align', 'text-decoration-style', 'text-decoration-color', '--line-color']

const removeStyles = (element: HTMLElement): void => {
  const styles = ALLOWED_STYLES.map((name) => ({ name, value: element.style.getPropertyValue(name) })).filter(({ value }) => value)
  element.removeAttribute('style')
  styles.forEach(({ name, value }) => element.style.setProperty(name, value))
}

export const sanitizeHtml = (html: string, isSponsored: boolean = false): string => {
  const fragment = DOMPurify.sanitize(html, { RETURN_DOM_FRAGMENT: true, FORBID_TAGS })
  if (!fragment) return ''
  fragment.querySelectorAll<HTMLElement>('[style]').forEach(removeStyles)
  fragment.querySelectorAll(EXTERNAL_LINK).forEach((link) => {
    link.setAttribute('target', '_blank')
    link.setAttribute('rel', isSponsored ? 'sponsored noopener noreferrer nofollow' : 'noopener noreferrer nofollow')
  })
  const container = document.createElement('div')
  container.appendChild(fragment)
  return container.innerHTML
}
