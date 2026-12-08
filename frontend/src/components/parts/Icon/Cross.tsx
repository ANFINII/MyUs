export type Weight = 'normal' | 'bold'

const STROKE: Record<Weight, number> = { normal: 0.25, bold: 0.5 }

interface Props {
  size: string
  weight?: Weight
  className?: string
}

export default function IconCross(props: Props): React.JSX.Element {
  const { size, weight = 'normal', className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" stroke="currentColor" strokeWidth={STROKE[weight]} strokeLinejoin="round" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" />
    </svg>
  )
}
