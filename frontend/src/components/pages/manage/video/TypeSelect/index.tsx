import { useTranslation } from 'react-i18next'
import { VideoType } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useLiveEnabled } from 'components/hooks/useLiveEnabled'
import IconBroadcast from 'components/parts/Icon/Broadcast'
import IconPhone from 'components/parts/Icon/Phone'
import IconVideo from 'components/parts/Icon/Video'
import style from './TypeSelect.module.scss'

interface Props {
  value: VideoType
  disabled: boolean
  onSelect: (type: VideoType) => void
}

export default function VideoTypeSelect(props: Props): React.JSX.Element {
  const { value, disabled, onSelect } = props

  const { t } = useTranslation()
  const isLiveEnabled = useLiveEnabled()

  const liveItem = { type: VideoType.Live, icon: <IconBroadcast size="24" />, hint: t('manage.video.liveType') }

  const items = [
    { type: VideoType.Normal, icon: <IconVideo size="24" />, hint: t('manage.video.normalType') },
    ...(isLiveEnabled || value === VideoType.Live ? [liveItem] : []),
    { type: VideoType.Short, icon: <IconPhone size="24" />, hint: t('manage.video.shortType') },
  ]

  return (
    <div className={style.types}>
      {items.map((item) => (
        <button key={item.type} type="button" disabled={disabled} aria-pressed={value === item.type} className={cx(style.type, value === item.type && style.active)} onClick={() => onSelect(item.type)}>
          {item.icon}
          <span>{t(`videoType.${item.type}`)}</span>
          <small>{item.hint}</small>
        </button>
      ))}
    </div>
  )
}
