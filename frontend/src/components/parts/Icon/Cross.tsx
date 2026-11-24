import cx from 'utils/functions/cx'

type CrossType = 'defalt' | 'line'

interface Props {
  size: string
  type?: CrossType
  className?: string
  onClick?: () => void
}

export default function IconCross(props: Props): React.JSX.Element {
  const { size, type = 'defalt', className = '', onClick } = props

  return (
    <>
      {type === 'defalt' && (
        <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width={size} height={size} className={cx('bi bi-x', className)} onClick={onClick}>
          <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z" />
        </svg>
      )}
      {type === 'line' && (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" strokeLinecap="round" viewBox="0 0 16 16" width={size} height={size} className={className} onClick={onClick}>
          <path d="M2.5 2.5l11 11M13.5 2.5l-11 11" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
    </>
  )
}
