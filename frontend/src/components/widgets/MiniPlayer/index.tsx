import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import ButtonClose from 'components/parts/Button/Close'
import ExImage from 'components/parts/ExImage'
import IconChevron from 'components/parts/Icon/Chevron'
import IconPlaylist from 'components/parts/Icon/Playlist'
import IconShuffle from 'components/parts/Icon/Shuffle'
import AudioPlayer from 'components/widgets/AudioPlayer'
import MiniPlayerTitle from './Title'
import style from './MiniPlayer.module.scss'

export default function MiniPlayer(): React.JSX.Element {
  const { t } = useTranslation()
  const { current, audioRef, isShuffle, repeat, next, prev, toggleShuffle, toggleRepeat, close } = useAudioPlayer()

  if (current === undefined) return <></>

  return (
    <div className={style.mini_player}>
      <ExImage src={current.thumbnail || current.channel.avatar} width="40" height="40" className={style.thumbnail} />
      <div className={style.info}>
        <MiniPlayerTitle key={current.ulid} href={`/media/audio/${current.ulid}`} title={current.title} />
        <span className={style.channel}>{current.channel.name}</span>
      </div>
      <button type="button" title={t('player.playlist')} className={cx(style.button, style.playlist)}>
        <IconPlaylist size="16" />
      </button>
      <button type="button" title={t('player.shuffle')} className={cx(style.button, style.shuffle, isShuffle && style.active)} onClick={toggleShuffle}>
        <IconShuffle size="16" />
      </button>
      <button type="button" className={cx(style.button, style.prev)} onClick={prev}>
        <IconChevron size="16" type="left" />
      </button>
      <AudioPlayer key={current.ulid} src={current.audio} ulid={current.ulid} gain={current.gain} autoPlay isVolumeInline audioRef={audioRef} repeat={repeat} onEnded={next} onRepeat={toggleRepeat} className={style.player} />
      <button type="button" className={cx(style.button, style.next)} onClick={next}>
        <IconChevron size="16" type="right" />
      </button>
      <ButtonClose size="l" background="dark_gray" className={style.close} onClick={close} />
    </div>
  )
}
