import { useTranslation } from 'react-i18next'
import { AnalyticsMediaOut } from 'api/schema/analytics'
import { mediaPathMap } from 'utils/constants/map'
import { useDatetime } from 'components/hooks/useDatetime'
import { useRouter } from 'components/hooks/useRouter'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import style from './MediaInfo.module.scss'
import section from '../Section/Section.module.scss'

interface Props {
  data: AnalyticsMediaOut
}

export default function AnalyticsMediaInfo(props: Props): React.JSX.Element {
  const { data } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { formatDatetime } = useDatetime()

  const handleMedia = () => router.push(`/media/${mediaPathMap[data.mediaType]}/${data.ulid}`)

  return (
    <section className={section.section}>
      <div className={style.media}>
        {data.thumbnail && <ExImage src={data.thumbnail} width="160" height="90" className={style.media_image} />}
        <div className={style.media_info}>
          <span className={style.media_meta}>
            {data.mediaType}・{t('manage.table.publishedAt')} {formatDatetime(data.publishedAt)}
          </span>
          <h2 className={style.media_title}>{data.title}</h2>
          <Button color="white" size="s" name={t('manage.analytics.viewMedia')} onClick={handleMedia} />
        </div>
      </div>
    </section>
  )
}
