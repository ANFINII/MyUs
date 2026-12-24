const FRAME = 'M14 3a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM2 2a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z'
const PANEL = 'M2 2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z'
const LETTERS = 'M2.8 5H4v2.4h2.3V5h1.2v6H6.3V8.45H4V11H2.8zM8.7 5h2.5c1.25 0 2.05.7 2.05 1.8 0 .8-.4 1.35-1.05 1.6L13.4 11h-1.35L11 8.6H9.9V11H8.7zM9.9 6v1.6h1.2c.6 0 .95-.3.95-.8S11.7 6 11.1 6z'

interface Props {
  size: string
  type: 'fill' | 'line'
  className?: string
}

export default function IconHires(props: Props): React.JSX.Element {
  const { size, type, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width={size} height={size} className={className}>
      {type === 'fill' && <path fillRule="evenodd" d={PANEL + LETTERS} />}
      {type === 'line' && <path d={FRAME} />}
      {type === 'line' && <path fillRule="evenodd" d={LETTERS} />}
    </svg>
  )
}
