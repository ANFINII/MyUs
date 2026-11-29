interface Props {
  size: string
  className?: string
}

export default function IconAi(props: Props): React.JSX.Element {
  const { size, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <path d="M7.66 1.3a.4.4 0 0 1 .68 0l1.3 2.53 2.53 1.3a.4.4 0 0 1 0 .68l-2.53 1.3-1.3 2.53a.4.4 0 0 1-.68 0l-1.3-2.53-2.53-1.3a.4.4 0 0 1 0-.68l2.53-1.3zM12.8 9.6a.3.3 0 0 1 .5 0l.65 1.25 1.25.65a.3.3 0 0 1 0 .5l-1.25.65-.65 1.25a.3.3 0 0 1-.5 0l-.65-1.25-1.25-.65a.3.3 0 0 1 0-.5l1.25-.65zM3.3 10.6a.3.3 0 0 1 .5 0l.5.95.95.5a.3.3 0 0 1 0 .5l-.95.5-.5.95a.3.3 0 0 1-.5 0l-.5-.95-.95-.5a.3.3 0 0 1 0-.5l.95-.5z" />
    </svg>
  )
}
