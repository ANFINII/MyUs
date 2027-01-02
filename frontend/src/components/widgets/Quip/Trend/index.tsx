import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { quipHashtagTrendQuery } from 'lib/query/options'
import Link from 'components/parts/Link'
import style from './QuipTrend.module.scss'

interface Props {
  title?: string
  className?: string
  onClick?: () => void
}

export default function QuipTrend(props: Props): React.JSX.Element {
  const { title, className, onClick } = props

  const { t } = useTranslation()
  const trend = useQuery(quipHashtagTrendQuery())

  const items = trend.data ?? []

  if (items.length === 0) return <></>

  return (
    <section className={className} onClick={onClick}>
      <div className={style.box}>
        <h2 className={style.title}>{title ?? t('quip.trend.title')}</h2>
        {items.map((item, index) => (
          <Link key={item.name} href={`/quip?hashtag=${encodeURIComponent(item.name)}`} className={style.item}>
            <span className={style.rank}>{index + 1}</span>
            <div className={style.info}>
              <span className={style.name}>#{item.name}</span>
              <span className={style.count}>{t('quip.trend.count', { count: item.count })}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
