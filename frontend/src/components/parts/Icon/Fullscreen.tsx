type FullscreenType = 'enter' | 'exit'

interface Props {
  size: string
  type: FullscreenType
  className?: string
}

export default function IconFullscreen(props: Props): React.JSX.Element {
  const { size, type, className } = props

  return (
    <>
      {type === 'enter' && (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeWidth="2.25" viewBox="0 0 24 24" width={size} height={size} className={className}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3" />
        </svg>
      )}
      {type === 'exit' && (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeWidth="2.25" viewBox="0 0 24 24" width={size} height={size} className={className}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 4v3a2 2 0 0 1-2 2H4M15 4v3a2 2 0 0 0 2 2h3M20 15h-3a2 2 0 0 0-2 2v3M4 15h3a2 2 0 0 1 2 2v3" />
        </svg>
      )}
    </>
  )
}
