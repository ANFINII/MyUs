import cx from 'utils/functions/cx'
import style from './Section.module.scss'

interface Props {
  children: React.ReactNode
  title: string
  className?: string
  head?: React.ReactNode
}

export default function AnalyticsSection(props: Props): React.JSX.Element {
  const { children, title, className, head } = props

  return (
    <section className={cx(style.section, className)}>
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
