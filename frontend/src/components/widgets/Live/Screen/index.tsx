import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { liveQuery } from 'lib/query/options'
import { LiveStatus } from 'utils/constants/enum'
import { useDatetime } from 'components/hooks/useDatetime'
import ExImage from 'components/parts/ExImage'
import Label from 'components/parts/Label'
import LivePlayer from '../Player'
import style from '../Live.module.scss'

interface Props {
  ulid: string
  poster: string
}

export default function LiveScreen(props: Props): React.JSX.Element {
  const { ulid, poster } = props

  const { t } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { data } = useQuery(liveQuery(ulid))

  if (!data) return <ExImage src={poster} />

  if (data.status === LiveStatus.Live && data.url !== '') {
    return (
      <div className={style.screen}>
        <LivePlayer url={data.url} poster={poster} />
        <div className={style.head}>
          <Label label={t('live.status.Live')} color="orange" />
          <Label label={t('live.viewers', { count: data.viewerCount })} color="dark" />
        </div>
      </div>
    )
  }

  const message = data.status === LiveStatus.Ended ? t('live.ended') : t('live.from', { datetime: formatDatetime(data.startsAt) })

  return (
    <div className={style.screen}>
      <ExImage src={poster} />
      <p className={style.message}>{message}</p>
    </div>
  )
}
