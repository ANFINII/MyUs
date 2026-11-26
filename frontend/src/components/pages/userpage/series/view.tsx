import { useTranslation } from 'react-i18next'
import { SeriesDetail } from 'types/internal/series'
import { UserpageTab } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { formatCount } from 'utils/functions/media/common'
import { useDatetime } from 'components/hooks/useDatetime'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import AvatarLink from 'components/parts/Avatar/Link'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import ShareButton from 'components/widgets/Button/Share'
import Empty from 'components/widgets/Status/Empty'
import style from '../Collection.module.scss'

interface Props {
  data: SeriesDetail
}

export default function UserpageSeries(props: Props): React.JSX.Element {
  const { data } = props
  const { ulid, title, mediaType, channel, items } = data

  const router = useRouter()
  const { t } = useTranslation()
  const { formatNumericDate } = useDatetime()

  const mediaPath = mediaType.toLowerCase()
  const image = items[0]?.image || channel.avatar

  const handleUserpage = () => router.push({ pathname: `/userpage/${channel.ownerUlid}`, query: { channel: channel.ulid, tab: UserpageTab.Series } })

  const button = <Button color="purple" size="s" name={t('setting.mypage.userpage')} onClick={handleUserpage} />

  return (
    <Main title="Series" type="table" isFooter={false} button={button}>
      <section className={style.header}>
        <div className={style.thumbnail_box}>
          <ExImage src={image} className={style.thumbnail} />
        </div>
        <div className={style.info}>
          <div className={style.heading}>
            <div className={style.meta}>
              <AvatarLink size="s" src={channel.avatar} ulid={channel.ownerUlid} title={channel.name} />
              <span>{channel.name}</span>
              <span>{mediaType}</span>
              <span>{t('media.series.count', { count: items.length })}</span>
            </div>
            <h2 className={style.title}>{title}</h2>
          </div>
          <div className={style.actions}>
            <ShareButton path={`/userpage/series/${ulid}`} />
          </div>
        </div>
      </section>

      {items.length > 0 ? (
        <div className={style.list}>
          <div className={cx(style.row, style.list_header)}>
            <span className={style.index}>#</span>
            <span className={style.header_title}>{t('playlist.title')}</span>
            <div className={style.columns}>
              <span className={style.read}>{t('manage.table.view')}</span>
              <span className={style.date}>{t('playlist.publishDate')}</span>
            </div>
          </div>
          <ul>
            {items.map((item, index) => (
              <li key={item.ulid}>
                <Link href={`/media/${mediaPath}/${item.ulid}`} className={cx(style.row, style.item)}>
                  <span className={style.index}>{String(index + 1).padStart(3, '0')}</span>
                  <ExImage src={item.image || channel.avatar} className={style.item_thumbnail} />
                  <div className={style.item_text}>
                    <div className={style.item_title}>{item.title}</div>
                    <div className={style.item_channel}>{channel.name}</div>
                  </div>
                  <div className={style.columns}>
                    <span className={style.read}>{formatCount(item.viewCount)}</span>
                    <time className={style.date}>{formatNumericDate(item.publishedAt)}</time>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <Empty content={t('media.series.empty')} />
      )}
    </Main>
  )
}
