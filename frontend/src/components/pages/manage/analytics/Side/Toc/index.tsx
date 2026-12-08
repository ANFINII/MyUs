import { useTranslation } from 'react-i18next'
import { AnalyticsTocItem } from 'types/internal/analytics'
import cx from 'utils/functions/cx'
import style from '../../Analytics.module.scss'

interface Props<T extends string> {
  items: AnalyticsTocItem<T>[]
  selected?: T
  onSelect: (key: T) => void
}

export default function AnalyticsSideToc<T extends string>(props: Props<T>): React.JSX.Element {
  const { items, selected, onSelect } = props

  const { t } = useTranslation()

  return (
    <nav className={style.toc}>
      <span className={style.side_label}>{t('manage.analytics.kind')}</span>
      {items.map((item) => (
        <button key={item.key} type="button" className={cx(style.toc_link, item.key === selected && style.toc_on)} onClick={() => onSelect(item.key)}>
          <span className={cx(style.toc_dot, style[`toc_dot_${item.color}`])} />
          {item.label}
        </button>
      ))}
    </nav>
  )
}
