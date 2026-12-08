import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import { useRouter } from 'components/hooks/useRouter'
import ButtonClose from 'components/parts/Button/Close'
import ExImage from 'components/parts/ExImage'
import IconChevront from 'components/parts/Icon/Chevront'
import IconShuffle from 'components/parts/Icon/Shuffle'
import AudioPlayer from 'components/widgets/AudioPlayer'
import MiniPlayerTitle from './Title'
import style from './MiniPlayer.module.scss'

const PLAYER_DETAIL_PATH = /^\/media\/(video|audio)\/[^/]+$/

export default function MiniPlayer(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()
  const { current, audioRef, isShuffle, repeat, next, prev, toggleShuffle, toggleRepeat, close } = useAudioPlayer()

  const isPlayerDetail = PLAYER_DETAIL_PATH.test(router.pathname)

  useEffect(() => {
    if (isPlayerDetail) close()
  }, [isPlayerDetail, close])

  if (current === undefined || isPlayerDetail) return <></>

  return (
    <div className={style.mini_player}>
      <ExImage src={current.image || current.channel.avatar} width="40" height="40" className={style.thumbnail} />
      <div className={style.info}>
        <MiniPlayerTitle key={current.ulid} href={`/media/audio/${current.ulid}`} title={current.title} />
        <span className={style.channel}>{current.channel.name}</span>
      </div>
      <button type="button" title={t('player.shuffle')} className={cx(style.button, style.shuffle, isShuffle && style.active)} onClick={toggleShuffle}>
        <IconShuffle size="16" />
      </button>
      <button type="button" className={cx(style.button, style.prev)} onClick={prev}>
        <IconChevront width="16" height="16" type="left" />
      </button>
      <AudioPlayer key={current.ulid} src={current.audio} ulid={current.ulid} gain={current.gain} autoPlay isVolumeInline audioRef={audioRef} repeat={repeat} onEnded={next} onRepeat={toggleRepeat} className={style.player} />
      <button type="button" className={cx(style.button, style.next)} onClick={next}>
        <IconChevront width="16" height="16" type="right" />
      </button>
      <ButtonClose size="l" weight="thin" background="dark" className={style.close} onClick={close} />
    </div>
  )
}
