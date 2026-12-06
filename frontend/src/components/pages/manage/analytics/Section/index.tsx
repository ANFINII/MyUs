import style from './Section.module.scss'

interface Props {
  children: React.ReactNode
  title: string
  head?: React.ReactNode
}

export default function AnalyticsSection(props: Props): React.JSX.Element {
  const { children, title, head } = props

  return (
    <section className={style.section}>
      {head === undefined ? (
        <h2 className={style.section_title}>{title}</h2>
      ) : (
        <div className={style.section_head}>
          <h2 className={style.section_title}>{title}</h2>
          {head}
        </div>
      )}
      {children}
    </section>
  )
}
