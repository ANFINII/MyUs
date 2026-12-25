const FILL_PREV = 'M4 4a.5.5 0 0 1 1 0v3.248l6.267-3.636c.54-.313 1.232.066 1.232.696v7.384c0 .63-.692 1.01-1.232.697L5 8.753V12a.5.5 0 0 1-1 0z'
const FILL_NEXT = 'M12.5 4a.5.5 0 0 0-1 0v3.248L5.233 3.612C4.693 3.3 4 3.678 4 4.308v7.384c0 .63.692 1.01 1.233.697L11.5 8.753V12a.5.5 0 0 0 1 0z'
const STROKE: React.CSSProperties = { strokeWidth: 1.35, vectorEffect: 'non-scaling-stroke' }

interface Props {
  size: string
  type: 'prev' | 'next'
  isFill?: boolean
  className?: string
}

export default function IconSkipTrack(props: Props): React.JSX.Element {
  const { size, type, isFill = false, className } = props

  if (isFill) {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width={size} height={size} className={className}>
        <path d={type === 'prev' ? FILL_PREV : FILL_NEXT} />
      </svg>
    )
  }

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <path d={type === 'prev' ? 'M4.5 4v8' : 'M11.5 4v8'} style={STROKE} />
      <path d={type === 'prev' ? 'M12 4.3 5.6 8l6.4 3.7z' : 'M4 4.3 10.4 8 4 11.7z'} style={STROKE} />
    </svg>
  )
}
