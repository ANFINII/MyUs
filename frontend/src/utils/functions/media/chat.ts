const NAV_WIDTH_KEY = 'chat_nav_width'
const THREAD_WIDTH_KEY = 'chat_thread_width'

const getWidth = (key: string): number | undefined => {
  try {
    const value = localStorage.getItem(key)
    if (value === null) return undefined
    const width = Number(value)
    return Number.isFinite(width) && width > 0 ? width : undefined
  } catch {
    return undefined
  }
}

const saveWidth = (key: string, width: number): void => {
  try {
    localStorage.setItem(key, String(width))
  } catch {
    return
  }
}

export const getNavWidth = (): number | undefined => getWidth(NAV_WIDTH_KEY)

export const saveNavWidth = (width: number): void => saveWidth(NAV_WIDTH_KEY, width)

export const getThreadWidth = (): number | undefined => getWidth(THREAD_WIDTH_KEY)

export const saveThreadWidth = (width: number): void => saveWidth(THREAD_WIDTH_KEY, width)

const scrollArea = (element: HTMLElement): HTMLElement | null => {
  let parent = element.parentElement
  while (parent) {
    const { overflowY } = getComputedStyle(parent)
    if (overflowY === 'auto' || overflowY === 'scroll') return parent
    parent = parent.parentElement
  }
  return null
}

export const bottomSpace = (element: HTMLElement): number => {
  const area = scrollArea(element)
  const footer = area?.querySelector('footer')
  const bottom = footer ? footer.getBoundingClientRect().top : (area?.getBoundingClientRect().bottom ?? window.innerHeight)
  return bottom - element.getBoundingClientRect().bottom
}

export const messageElementId = (ulid: string): string => `message_${ulid}`
