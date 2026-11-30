interface Props {
  size: string
  className?: string
}

export default function IconNote(props: Props): React.JSX.Element {
  const { size, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <ellipse cx="3.4" cy="12.2" rx="2.6" ry="2" transform="rotate(-20 3.4 12.2)" />
      <rect x="5" y="1.5" width="1" height="10.6" />
      <path d="M6 1.5C6.4 4 9.1 4.6 10.1 6.8C10.8 8.3 10.5 9.6 9.8 10.6C10.1 9.2 9.8 8.1 8.7 7.2C7.9 6.5 6.8 6.1 6 5.6Z" />
      <path d="M13.3 8.3v5.7M11.4 12.1l1.9 1.9 1.9-1.9" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
