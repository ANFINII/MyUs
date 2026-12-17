import { useCallback } from 'react'
import { impressionSource } from 'lib/source'
import { postAnalyticsImpression } from 'api/internal/analytics'
import { AnalyticsImpressionItemIn } from 'api/schema/analytics'
import { MediaType } from 'utils/constants/enum'

const IMPRESSION_SEND_MS = 1000
const IMPRESSION_ITEMS_MAX = 50

const queue: AnalyticsImpressionItemIn[] = []
let timer: ReturnType<typeof setTimeout> | undefined

const flush = () => {
  timer = undefined
  const items = queue.splice(0, IMPRESSION_ITEMS_MAX)
  if (items.length === 0) return
  postAnalyticsImpression({ source: impressionSource(), items })
  if (queue.length > 0) timer = setTimeout(flush, IMPRESSION_SEND_MS)
}

const enqueue = (item: AnalyticsImpressionItemIn) => {
  queue.push(item)
  if (timer === undefined) timer = setTimeout(flush, IMPRESSION_SEND_MS)
}

export function useImpression(mediaType: MediaType, ulid: string): (element: HTMLElement | null) => (() => void) | undefined {
  return useCallback(
    (element: HTMLElement | null) => {
      if (!element) return

      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return
          enqueue({ ulid, mediaType })
          observer.disconnect()
        },
        { threshold: 0.5 },
      )

      observer.observe(element)
      return () => observer.disconnect()
    },
    [mediaType, ulid],
  )
}
