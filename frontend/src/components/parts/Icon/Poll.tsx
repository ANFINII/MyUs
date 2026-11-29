interface Props {
  size: string
  className?: string
}

export default function IconPoll(props: Props): React.JSX.Element {
  const { size, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <circle cx="2.5" cy="3" r="1.5" />
      <circle cx="2.5" cy="8" r="1.5" />
      <circle cx="2.5" cy="13" r="1.5" />
      <rect x="5.5" y="1.8" width="9.5" height="2.4" rx="1.2" />
      <rect x="5.5" y="6.8" width="6.5" height="2.4" rx="1.2" />
      <rect x="5.5" y="11.8" width="4" height="2.4" rx="1.2" />
    </svg>
  )
}
