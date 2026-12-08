type QuipType = 'fill' | 'line'

interface Props {
  size: string
  type?: QuipType
  className?: string
}

export default function IconQuip(props: Props): React.JSX.Element {
  const { size, type = 'fill', className } = props

  return (
    <>
      {type === 'fill' && (
        <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width={size} height={size} className={className}>
          <path fillRule="evenodd" d="M3.5 1.5h9a3 3 0 0 1 3 3v4a3 3 0 0 1 -3 3H7.2l-3.1 3.05a.55.55 0 0 1-.95-.4V11.5H3.5a3 3 0 0 1 -3-3V4.5a3 3 0 0 1 3-3zM4.6 4.1h6.8a0.6 0.6 0 0 1 0 1.2h-6.8a0.6 0.6 0 0 1 0 -1.2zM4.6 6.7h3.8a0.6 0.6 0 0 1 0 1.2h-3.8a0.6 0.6 0 0 1 0 -1.2z" />
        </svg>
      )}
      {type === 'line' && (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 16 16" width={size} height={size} className={className}>
          <path d="M3.7 1.1h8.6a2.6 2.6 0 0 1 2.6 2.6v4.6a2.6 2.6 0 0 1 -2.6 2.6H7.1l-2.9 2.9a.4.4 0 0 1-.7-.28V10.9H3.7a2.6 2.6 0 0 1 -2.6-2.6V3.7a2.6 2.6 0 0 1 2.6-2.6z" />
          <path d="M4.4 4.6h7.2M4.4 7.2h4.4" />
        </svg>
      )}
    </>
  )
}
