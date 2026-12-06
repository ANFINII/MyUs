interface Props {
  size: string
  className?: string
}

export default function IconQuip(props: Props): React.JSX.Element {
  const { size, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <path fillRule="evenodd" d="M3.5 1.5h9a3 3 0 0 1 3 3v4a3 3 0 0 1 -3 3H7.2l-3.1 3.05a.55.55 0 0 1-.95-.4V11.5H3.5a3 3 0 0 1 -3-3V4.5a3 3 0 0 1 3-3zM4.6 4.1h6.8a0.6 0.6 0 0 1 0 1.2h-6.8a0.6 0.6 0 0 1 0 -1.2zM4.6 6.7h3.8a0.6 0.6 0 0 1 0 1.2h-3.8a0.6 0.6 0 0 1 0 -1.2z" />
    </svg>
  )
}
