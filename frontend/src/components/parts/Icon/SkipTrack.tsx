const STROKE: React.CSSProperties = { strokeWidth: 1.35, vectorEffect: 'non-scaling-stroke' }

interface Props {
  size: string
  type: 'prev' | 'next'
  className?: string
}

export default function IconSkipTrack(props: Props): React.JSX.Element {
  const { size, type, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <path d={type === 'prev' ? 'M4.5 4v8' : 'M11.5 4v8'} style={STROKE} />
      <path d={type === 'prev' ? 'M12 4.3 5.6 8l6.4 3.7z' : 'M4 4.3 10.4 8 4 11.7z'} style={STROKE} />
    </svg>
  )
}
