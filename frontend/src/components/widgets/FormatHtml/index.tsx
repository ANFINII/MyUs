import { sanitizeHtml } from 'utils/functions/sanitize'
import LinkEmbed from 'components/widgets/Link/Embed'

interface Props {
  content: string
  isSponsored?: boolean
}

type Part = { html: string } | { href: string }

const splitParts = (html: string): Part[] => {
  const container = document.createElement('div')
  container.innerHTML = html
  const parts: Part[] = []
  container.childNodes.forEach((node) => {
    const href = node instanceof HTMLElement && node.getAttribute('data-type') === 'link-card' ? (node.getAttribute('data-href') ?? '') : ''
    const last = parts[parts.length - 1]
    const outer = node instanceof HTMLElement ? node.outerHTML : (node.textContent ?? '')
    if (href) parts.push({ href })
    else if (last && 'html' in last) last.html += outer
    else parts.push({ html: outer })
  })
  return parts
}

export default function FormatHtml(props: Props): React.JSX.Element {
  const { content, isSponsored } = props

  const parts = splitParts(sanitizeHtml(content, isSponsored))

  return (
    <div>
      {parts.map((part, i) => ('html' in part ? <div key={i} dangerouslySetInnerHTML={{ __html: part.html }} /> : <div key={i} className="mb_8"><LinkEmbed href={part.href} /></div>))}
    </div>
  )
}
