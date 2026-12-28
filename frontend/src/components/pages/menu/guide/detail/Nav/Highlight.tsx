import style from './Nav.module.scss'

interface Props {
  text: string
  word: string
}

export default function Highlight(props: Props): React.JSX.Element {
  const { text, word } = props

  const start = word === '' ? -1 : text.toLowerCase().indexOf(word.toLowerCase())
  if (start < 0) return <>{text}</>

  const end = start + word.length

  return (
    <>
      {text.slice(0, start)}
      <mark className={style.mark}>{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  )
}
