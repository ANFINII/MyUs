const STROKE = { normal: 1.4, bold: 1.7 }

interface Props {
  size: string
  weight?: 'normal' | 'bold'
  className?: string
}

export default function IconRepost(props: Props): React.JSX.Element {
  const { size, weight = 'normal', className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeWidth={STROKE[weight]} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <path d="M8 12.5H5.5A1.5 1.5 0 0 1 4 11V3.8M1.8 6 4 3.8 6.2 6M8 3.5h2.500A1.500 1.500 0 0 1 12 5v7.2M9.8 10l2.2 2.2 2.2-2.2" />
    </svg>
  )
}
