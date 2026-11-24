interface Props {
  size: string
  className?: string
}

export default function IconFullscreenEnter(props: Props): React.JSX.Element {
  const { size, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 18 18" width={size} height={size} className={className}>
      <path d="M8.43 3.617A1 1 0 0 1 9.354 3H14c.552 0 1 .449 1 1v4.646a.996 .996 0 0 1 -1.001 1 1 1 0 0 1 -.706 -.293l-4.647 -4.647a1 1 0 0 1 -.216 -1.089m-4.812 4.812a1 1 0 0 1 1.089 .217l4.647 4.647a.998 .998 0 0 1 -.708 1.706H4c-.552 0 -1 -.449 -1 -1V9.353a1 1 0 0 1 .618 -.924" />
    </svg>
  )
}
