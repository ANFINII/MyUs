interface Props {
  size: string
  className?: string
}

export default function IconClock(props: Props): React.JSX.Element {
  const { size, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <circle cx="8" cy="8" r="6.5" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 4.5V8l2.5 1.5" />
    </svg>
  )
}
