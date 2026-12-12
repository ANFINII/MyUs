import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { getPlaylist, getPlaylistsMe } from 'api/internal/media/collection/playlist'
import { AudioOut } from 'api/schema/media'
import { PlaylistOut } from 'api/schema/media/collection/playlist'
import { FetchError } from 'utils/constants/enum'
import { ALL_PLAYLIST } from 'utils/constants/playlist'
import cx from 'utils/functions/cx'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import ButtonClose from 'components/parts/Button/Close'
import ExImage from 'components/parts/ExImage'
import IconChevron from 'components/parts/Icon/Chevron'
import IconPlaylist from 'components/parts/Icon/Playlist'
import IconShuffle from 'components/parts/Icon/Shuffle'
import AudioPlayer from 'components/widgets/AudioPlayer'
import MiniPlayerPlaylist from './Playlist'
import MiniPlayerTitle from './Title'
import style from './MiniPlayer.module.scss'

export default function MiniPlayer(): React.JSX.Element {
  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { current, playlistUlid, audioRef, isShuffle, repeat, play, playShuffle, next, prev, toggleShuffle, toggleRepeat, close } = useAudioPlayer()
  const [isPlaylist, setIsPlaylist] = useState<boolean>(false)
  const [playlists, setPlaylists] = useState<PlaylistOut[]>([])

  const handlePlaylist = async () => {
    if (isPlaylist) return setIsPlaylist(false)
    setIsPlaylist(true)
    if (!user.isActive) return
    const ret = await getPlaylistsMe()
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Get), true)
    setPlaylists(ret.value.items)
  }

  const handlePlaylistPlay = async (ulid: string) => {
    const ret = await getPlaylist(ulid)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Get), true)
    if (ret.value.audios.length === 0) return handleToast(t('playlist.emptyAudio'), true)
    play(ret.value.audios, 0, ulid)
  }

  const handlePlaylistShuffle = async (ulid: string) => {
    const ret = await getPlaylist(ulid)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Get), true)
    if (ret.value.audios.length === 0) return handleToast(t('playlist.emptyAudio'), true)
    playShuffle(ret.value.audios, ulid)
  }

  const handleAllShuffle = async () => {
    const rets = await Promise.all(playlists.map((p) => getPlaylist(p.ulid)))
    const audios = new Map<string, AudioOut>()
    for (const ret of rets) {
      if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Get), true)
      ret.value.audios.forEach((audio) => audios.set(audio.ulid, audio))
    }
    if (audios.size === 0) return handleToast(t('playlist.emptyAudio'), true)
    playShuffle([...audios.values()], ALL_PLAYLIST)
    handleToast(t('player.shuffleAllDone'), false)
  }

  const handleClose = () => {
    setIsPlaylist(false)
    close()
  }

  if (current === undefined) return <></>

  return (
    <div className={style.mini_player}>
      <ExImage src={current.thumbnail || current.channel.avatar} width="40" height="40" className={style.thumbnail} />
      <div className={style.info}>
        <MiniPlayerTitle key={current.ulid} href={`/media/audio/${current.ulid}`} title={current.title} />
        <span className={style.channel}>{current.channel.name}</span>
      </div>
      <div className={style.playlist}>
        <button type="button" title={t('player.playlist')} className={cx(style.button, isPlaylist && style.open, playlistUlid && style.in)} onClick={handlePlaylist}>
          <IconPlaylist size="16" />
        </button>
        {isPlaylist && <MiniPlayerPlaylist playlists={playlists} onPlaylist={handlePlaylistPlay} onShuffle={handlePlaylistShuffle} onShuffleAll={handleAllShuffle} />}
      </div>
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
      <ButtonClose size="l" background="dark_gray" className={style.close} onClick={handleClose} />
    </div>
  )
}
