import { useTranslation } from 'react-i18next'
import { RankingIn, RankingOut } from 'api/schema/media'
import { RankingPeriod } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { RANKING_MEDIA_TYPES } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Card from 'components/parts/Card'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import Tabs from 'components/parts/Tabs'
import style from './Ranking.module.scss'

interface Props {
  data: RankingOut[]
  params: RankingIn
}

export default function Ranking(props: Props): React.JSX.Element {
  const { data, params } = props

  const router = useRouter()
  const { t } = useTranslation()

  const mediaTypeItems = [{ key: '', label: t('filter.all') }, ...RANKING_MEDIA_TYPES.map((type) => ({ key: type, label: t(`menu.ranking.mediaType.${type}`) }))]
  const periodItems = Object.values(RankingPeriod).map((period) => ({ key: period, label: t(`menu.ranking.period.${period}`) }))

  const handleMediaType = (mediaType: string) => router.push({ pathname: router.pathname, query: { ...router.query, mediaType: mediaType || undefined } })
  const handlePeriod = (period: RankingPeriod) => router.push({ pathname: router.pathname, query: { ...router.query, period } })

  return (
    <Main title="Ranking" size="m">
      <div className={style.toolbar}>
        <Tabs items={mediaTypeItems} selected={params.mediaType ?? ''} onSelect={handleMediaType} />
        <Tabs items={periodItems} selected={params.period} type="pill" onSelect={handlePeriod} />
      </div>
      <p className={style.range}>{t(`menu.ranking.range.${params.period}`)}</p>

      {!data.length && <p className={style.empty}>{t('menu.ranking.empty')}</p>}

      <ol className={style.list}>
        {data.map((item, index) => (
          <li key={`${item.mediaType}-${item.ulid}`}>
            <Card>
              <Link href={`/media/${mediaPathMap[item.mediaType]}/${item.ulid}`} className={style.item}>
                <span className={style.rank}>{index + 1}</span>
                <ExImage src={item.thumbnail} alt={item.title} className={style.thumbnail} />
                <div className={style.info}>
                  <p className={style.title}>{item.title}</p>
                  <p className={style.sub}>
                    {item.channel.name}・{t(`menu.ranking.mediaType.${item.mediaType}`)}
                  </p>
                </div>
                <span className={style.count}>{t('menu.ranking.purchaseCount', { count: item.purchaseCount })}</span>
              </Link>
            </Card>
          </li>
        ))}
      </ol>
    </Main>
  )
}
