type Weight = 'normal' | 'medium' | 'bold'

const STROKE: Record<Weight, number> = { normal: 0, medium: 0.3, bold: 0.552 }

interface Props {
  size: string
  weight?: Weight
  type: 'left' | 'right' | 'up' | 'down'
  className?: string
}

export default function IconChevron(props: Props): React.JSX.Element {
  const { size, weight = 'normal', type, className } = props

  const stroke = STROKE[weight]
  const half = stroke / 2
  const box = 16 + stroke

  return (
    <>
      {type === 'left' && (
        <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" stroke="currentColor" strokeWidth={stroke} strokeLinejoin="round" viewBox={`${-half} ${-half} ${box} ${box}`} width={size} height={size} className={className}>
          <path fillRule="evenodd" d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0" />
        </svg>
      )}
      {type === 'right' && (
        <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" stroke="currentColor" strokeWidth={stroke} strokeLinejoin="round" viewBox={`${-half} ${-half} ${box} ${box}`} width={size} height={size} className={className}>
          <path fillRule="evenodd" d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708" />
        </svg>
      )}
      {type === 'up' && (
        <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" stroke="currentColor" strokeWidth={stroke} strokeLinejoin="round" viewBox={`${-half} ${-half} ${box} ${box}`} width={size} height={size} className={className}>
          <path fillRule="evenodd" d="M7.646 4.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1-.708.708L8 5.707l-5.646 5.647a.5.5 0 0 1-.708-.708z" />
        </svg>
      )}
      {type === 'down' && (
        <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" stroke="currentColor" strokeWidth={stroke} strokeLinejoin="round" viewBox={`${-half} ${-half} ${box} ${box}`} width={size} height={size} className={className}>
          <path fillRule="evenodd" d="M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708" />
        </svg>
      )}
    </>
  )
}
