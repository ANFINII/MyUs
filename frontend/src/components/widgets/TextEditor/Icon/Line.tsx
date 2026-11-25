interface Props {
  className?: string
}

export default function IconLine(props: Props): React.JSX.Element {
  const { className } = props

  return (
    <svg viewBox="0 0 18 18" className={className}>
      <line x1="4" x2="14" y1="4" y2="4" />
      <rect height="2" rx="1" ry="1" width="14" x="2" y="8" fill="currentColor" stroke="none" />
      <line x1="4" x2="14" y1="14" y2="14" />
    </svg>
  )
}
