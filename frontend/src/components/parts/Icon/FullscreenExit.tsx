interface Props {
  size: string
  className?: string
}

export default function IconFullscreenExit(props: Props): React.JSX.Element {
  const { size, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 18 18" width={size} height={size} className={className}>
      <path d="M10.117 1.93a.99 .99 0 0 1 1.09 .217L15.854 6.793A.998 .998 0 0 1 15.147 8.5H10.5c-.551 0 -1 -.449 -1 -1V2.854a1 1 0 0 1 .617 -.924m-7.263 7.57H7.5c.551 0 1 .449 1 1v4.646a.996 .996 0 0 1 -1.001 1.001 1 1 0 0 1 -.706 -.293l-4.646 -4.646a.998 .998 0 0 1 .707 -1.707z" />
    </svg>
  )
}
