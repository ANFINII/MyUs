import { useTranslation } from 'react-i18next'
import { VideoOut } from 'api/schema/media'
import IconSkipTrack from 'components/parts/Icon/SkipTrack'
import videoStyle from 'components/widgets/Video/Video.module.scss'

interface Props {
  prev?: VideoOut
  next?: VideoOut
  onSelect: (item: VideoOut) => void
}

export default function ShortTracks(props: Props): React.JSX.Element {
  const { prev, next, onSelect } = props

  const { t } = useTranslation()

  if (!prev && !next) return <></>

  const prevLabel = prev ? t('video.prev', { title: prev.title }) : undefined
  const nextLabel = next ? t('video.next', { title: next.title }) : undefined
  const handleSelect = (item: VideoOut) => () => onSelect(item)

  return (
    <>
      <button type="button" className={videoStyle.button} aria-label={prevLabel} title={prevLabel} disabled={!prev} onClick={prev && handleSelect(prev)}>
        <IconSkipTrack size="24" type="prev" isFill className={videoStyle.track_icon} />
      </button>
      <button type="button" className={videoStyle.button} aria-label={nextLabel} title={nextLabel} disabled={!next} onClick={next && handleSelect(next)}>
        <IconSkipTrack size="24" type="next" isFill className={videoStyle.track_icon} />
      </button>
    </>
  )
}
