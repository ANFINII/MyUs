import cx from 'utils/functions/cx'
import style from './Section.module.scss'

interface Props {
  children: React.ReactNode
  title?: string
  className?: string
  icon?: React.ReactNode
  badge?: React.ReactNode
  head?: React.ReactNode
}

export default function AnalyticsSection(props: Props): React.JSX.Element {
  const { children, title, className, icon, badge, head } = props

  const heading = !title ? undefined : icon || badge ? (
    <div className={style.section_heading}>
      {icon}
      <h2 className={style.section_title}>{title}</h2>
      {badge}
    </div>
  ) : (
    <h2 className={style.section_title}>{title}</h2>
  )

  return (
    <section className={cx(style.section, className)}>
      {head === undefined && !icon && !badge ? (
        heading
      ) : (
        <div className={style.section_head}>
          {heading}
          {head}
        </div>
      )}
      {children}
    </section>
  )
}
