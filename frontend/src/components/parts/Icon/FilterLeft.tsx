export type Weight = 'normal' | 'bold'

const STROKE: Record<Weight, number> = { normal: 0, bold: 0.35 }

interface Props {
  size: string
  weight?: Weight
  className?: string
}

export default function IconFilterLeft(props: Props): React.JSX.Element {
  const { size, weight = 'normal', className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" stroke="currentColor" strokeWidth={STROKE[weight]} strokeLinejoin="round" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <path d="M2 4.5a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5zM2 8a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5zM2 11.5a.5.5 0 0 1 .5-.5h3a.5.5 0 0 1 0 1h-3a.5.5 0 0 1-.5-.5z" />
    </svg>
  )
}
