interface Props {
  size: string
  className?: string
}

export default function IconBadge(props: Props): React.JSX.Element {
  const { size, className } = props

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width={size} height={size} className={className}>
      <path
        fillRule="evenodd"
        d="M10.067.87a2.89 2.89 0 0 0-4.134 0l-.622.638-.89-.011a2.89 2.89 0 0 0-2.924 2.924l.01.89-.636.622a2.89 2.89 0 0 0 0 4.134l.637.622-.011.89a2.89 2.89 0 0 0 2.924 2.924l.89-.01.622.636a2.89 2.89 0 0 0 4.134 0l.622-.637.89.011a2.89 2.89 0 0 0 2.924-2.924l-.01-.89.636-.622a2.89 2.89 0 0 0 0-4.134l-.637-.622.011-.89a2.89 2.89 0 0 0-2.924-2.924l-.89.01zM6.157 10.939c-.162.083-.346-.063-.313-.249l.349-1.987L4.713 7.294c-.138-.132-.066-.373.119-.399l2.057-.292L7.806 4.785c.083-.164.307-.164.389 0l.917 1.817 2.057.292c.185.026.257.267.118.399l-1.479 1.41.349 1.987c.033.186-.151.332-.313.249L8 9.991l-1.843.948z"
      />
    </svg>
  )
}
