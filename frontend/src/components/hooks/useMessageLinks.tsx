import { useMemo, MouseEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { messageLinksQuery } from 'lib/query/options'
import { MessageLinkOut } from 'api/schema/media/interaction/message'
import { externalLinkItemsOf, mediaLinkItemsOf, messageLinkHrefs, messageLinkPath, messageLinkUlid } from 'utils/functions/media/chat'
import { ExternalLinkItem, MediaLinkItem } from 'utils/functions/media/common'
import { parseUrl } from 'utils/functions/validation'
import { useRouter } from 'components/hooks/useRouter'

interface OutProps {
  links: { href: string; link: MessageLinkOut }[]
  mediaLinks: MediaLinkItem[]
  externalLinks: ExternalLinkItem[]
  handleLinkClick: (e: MouseEvent<HTMLElement>) => void
}

export function useMessageLinks(html: string): OutProps {
  const hrefs = useMemo(() => messageLinkHrefs(html), [html])

  const router = useRouter()
  const linkQuery = useQuery(messageLinksQuery(hrefs.map(messageLinkUlid)))

  const mediaLinks = useMemo(() => mediaLinkItemsOf(html), [html])
  const externalLinks = useMemo(() => externalLinkItemsOf(html), [html])

  const links = hrefs.flatMap((href) => {
    const link = linkQuery.data?.find((l) => l.ulid === messageLinkUlid(href))
    return link ? [{ href, link }] : []
  })

  const handleLinkClick = (e: MouseEvent<HTMLElement>) => {
    const link = e.target instanceof Element ? e.target.closest('a') : null
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return
    const url = parseUrl(link.href)
    if (url?.origin !== window.location.origin) return
    e.preventDefault()
    router.push(messageLinkPath(link.href))
  }

  return { links, mediaLinks, externalLinks, handleLinkClick }
}
