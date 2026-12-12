interface Props {
  size: string
  className?: string
}

export default function IconTheater(props: Props): React.JSX.Element {
  const { size, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24" width={size} height={size} className={className}>
      <rect x="2" y="6" width="20" height="12" rx="2.67" />
    </svg>
  )
}
