interface Props {
  size: string
  className?: string
}

export default function IconRepost(props: Props): React.JSX.Element {
  const { size, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <path d="M3 8V5a1.5 1.5 0 0 1 1.5-1.5h8.2M10.7 1.5l2 2-2 2M13 8v3a1.5 1.5 0 0 1-1.5 1.5H3.3M5.3 10.5l-2 2 2 2" />
    </svg>
  )
}
