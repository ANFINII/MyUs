import { MouseEvent } from 'react'
import { useRouter } from 'components/hooks/useRouter'

interface Props {
  href: string
  isNewTab?: boolean
  className?: string
  children: React.ReactNode
}

export default function Link(props: Props): React.JSX.Element {
  const { href, isNewTab = false, className, children } = props

  const router = useRouter()
  const fullHref = router.locale && href.startsWith('/') ? `/${router.locale}${href}` : href

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    router.push(href)
  }

  if (isNewTab) {
    return (
      <a href={fullHref} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    )
  }

  return (
    <a href={fullHref} className={className} onClick={handleClick}>
      {children}
    </a>
  )
}
