interface Props {
  size: string
  type: 'down' | 'up'
  className?: string
}

export default function IconSort(props: Props): React.JSX.Element {
  const { size, type, className } = props

  const arrow = type === 'down' ? 'M3.25 2.75v10.5M1.25 11.25l2 2 2-2' : 'M3.25 13.25V2.75M1.25 4.75l2-2 2 2'

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <path d={`${arrow}M8 4h6.8M8 8h4.8M8 12h2.8`} />
    </svg>
  )
}
