interface Props {
  size: string
  type: 'check' | 'dash'
  className?: string
}

export default function IconCheckBox(props: Props): React.JSX.Element {
  const { size, type, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 12 12" width={size} height={size} className={className}>
      {type === 'check' && <path d="M2.5 6.4l2.4 2.4 4.6-5" />}
      {type === 'dash' && <path d="M3 6h6" />}
    </svg>
  )
}
