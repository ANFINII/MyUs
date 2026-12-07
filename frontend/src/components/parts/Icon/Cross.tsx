interface Props {
  size: string
  className?: string
}

export default function IconCross(props: Props): React.JSX.Element {
  const { size, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeLinecap="round" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <path d="M2.5 2.5l11 11M13.5 2.5l-11 11" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
