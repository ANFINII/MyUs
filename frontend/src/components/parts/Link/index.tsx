import { MouseEvent } from 'react'
import { useRouter } from 'components/hooks/useRouter'

interface Props {
  href: string
  className?: string
  isNewTab?: boolean
  children: React.ReactNode
}

export default function Link(props: Props): React.JSX.Element {
  const { href, className, isNewTab = false, children } = props

  const router = useRouter()

  const fullHref = router.locale && href.startsWith('/') ? `/${router.locale}${href}` : href

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (isNewTab || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    router.push(href)
  }

  return (
    <a href={fullHref} target={isNewTab ? '_blank' : undefined} rel={isNewTab ? 'noopener noreferrer' : undefined} className={className} onClick={handleClick}>
      {children}
    </a>
  )
}
