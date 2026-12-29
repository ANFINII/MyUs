import style from './Detail.module.scss'

interface Props {
  title: string
  items: { key: string; node: React.ReactNode }[]
}

export default function GuideNote(props: Props): React.JSX.Element {
  const { title, items } = props

  return (
    <div className={style.note}>
      <h2>{title}</h2>
      <ul>
        {items.map(({ key, node }) => (
          <li key={key}>{node}</li>
        ))}
      </ul>
    </div>
  )
}
