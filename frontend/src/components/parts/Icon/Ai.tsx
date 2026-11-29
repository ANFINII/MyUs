interface Props {
  size: string
  className?: string
}

export default function IconAi(props: Props): React.JSX.Element {
  const { size, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <path d="M3 .5h10A2.5 2.5 0 0 1 15.5 3v10a2.5 2.5 0 0 1-2.5 2.5H3A2.5 2.5 0 0 1 .5 13V3A2.5 2.5 0 0 1 3 .5zm0 1.3A1.2 1.2 0 0 0 1.8 3v10c0 .66.54 1.2 1.2 1.2h10c.66 0 1.2-.54 1.2-1.2V3c0-.66-.54-1.2-1.2-1.2z" />
      <path transform="translate(8.05 8) scale(1.15) translate(-8.05 -8)" d="M6.2 4.6h1.3l2 6.8H8.2l-.4-1.5H5.9l-.4 1.5H4.2zm.7 1.7L6.2 8.8h1.3zM10.6 4.6h1.3v6.8h-1.3z" />
    </svg>
  )
}
