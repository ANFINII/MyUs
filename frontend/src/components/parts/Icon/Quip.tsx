interface Props {
  size: string
  className?: string
}

export default function IconQuip(props: Props): React.JSX.Element {
  const { size, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <path fillRule="evenodd" d="M2 1.5A1.5 1.5 0 0 0 .5 3v7A1.5 1.5 0 0 0 2 11.5h1.2V14.4a.5.5 0 0 0 .85.35L7 11.5h7a1.5 1.5 0 0 0 1.5-1.5V3A1.5 1.5 0 0 0 14 1.5zM4.1 3.2h7.8a0.6 0.6 0 0 1 0 1.2h-7.8a0.6 0.6 0 0 1 0 -1.2zM4.1 5.7h7.8a0.6 0.6 0 0 1 0 1.2h-7.8a0.6 0.6 0 0 1 0 -1.2zM4.1 8.2h4.3a0.6 0.6 0 0 1 0 1.2h-4.3a0.6 0.6 0 0 1 0 -1.2z" />
    </svg>
  )
}
