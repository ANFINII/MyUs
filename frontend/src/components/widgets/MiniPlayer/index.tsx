import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { getPlaylist, getPlaylistsMe } from 'api/internal/media/collection/playlist'
import { AudioOut } from 'api/schema/media'
import { PlaylistOut } from 'api/schema/media/collection/playlist'
import { FetchError } from 'utils/constants/enum'
import { ALL_PLAYLIST } from 'utils/constants/playlist'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import { useClickOutside } from 'components/hooks/useClickOutside'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import ExImage from 'components/parts/ExImage'
import IconCross from 'components/parts/Icon/Cross'
import IconHires from 'components/parts/Icon/Hires'
import IconPlaylist from 'components/parts/Icon/Playlist'
import IconShuffle from 'components/parts/Icon/Shuffle'
import IconSkipTrack from 'components/parts/Icon/SkipTrack'
import AudioPlayer from 'components/widgets/AudioPlayer'
import MiniPlayerButton from './Button'
import MiniPlayerPlaylist from './Playlist'
import MiniPlayerTitle from './Title'
import style from './MiniPlayer.module.scss'

export default function MiniPlayer(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { current, playlistUlid, audioRef, startTimeRef, speed, isShuffle, isHires, isHiresOnly, repeat, isPlayableHires, play, next, prev, toggleShuffle, toggleRepeat, toggleHires, close } = useAudioPlayer()
  const miniPlayerRef = useRef<HTMLDivElement>(null)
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
    play(ret.value.audios, 0, ulid, isHiresOnly)
  }

  const handleAllPlay = async () => {
    const rets = await Promise.all(playlists.map((p) => getPlaylist(p.ulid)))
    const audios = new Map<string, AudioOut>()
    for (const ret of rets) {
      if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Get), true)
      ret.value.audios.forEach((audio) => audios.set(audio.ulid, audio))
    }
    if (audios.size === 0) return handleToast(t('playlist.emptyAudio'), true)
    play([...audios.values()], 0, ALL_PLAYLIST, isHiresOnly)
  }

  const handleClose = () => {
    setIsPlaylist(false)
    close()
  }

  useClickOutside({ actionRef: miniPlayerRef, triggerRef: miniPlayerRef, isActive: isPlaylist, onClick: () => setIsPlaylist(false) })

  if (current === undefined) return <></>

  const isPlayable = isPlayableHires(current)

  return (
    <div ref={miniPlayerRef} className={style.mini_player}>
      <ExImage src={current.thumbnail || current.channel.avatar} width="40" height="40" className={style.thumbnail} />
      <div className={style.info}>
        <MiniPlayerTitle key={current.ulid} href={`/media/audio/${current.ulid}`} title={current.title} />
        <div className={style.sub}>
          <span className={style.channel}>{current.channel.name}</span>
        </div>
      </div>
      <div className={style.actions}>
        <div className={style.playlist}>
          <MiniPlayerButton title={t('player.playlist')} isOpen={isPlaylist} isActive={!!playlistUlid} onClick={handlePlaylist}>
            <IconPlaylist size="18" />
          </MiniPlayerButton>
          {isPlaylist && <MiniPlayerPlaylist playlists={playlists} onPlaylist={handlePlaylistPlay} onAllPlay={handleAllPlay} />}
        </div>
        <MiniPlayerButton title={t('player.hires')} isActive={isPlayable && isHires} isPressed={isPlayable && isHires} disabled={!isPlayable} onClick={toggleHires}>
          <IconHires size="22" type="line" />
        </MiniPlayerButton>
        <MiniPlayerButton title={t('player.shuffle')} isActive={isShuffle} onClick={toggleShuffle}>
          <IconShuffle size="18" />
        </MiniPlayerButton>
        <MiniPlayerButton className={style.close} onClick={handleClose}>
          <IconCross size="16" />
        </MiniPlayerButton>
      </div>
      <div className={style.controls}>
        <AudioPlayer key={current.ulid} src={current.audio} ulid={current.ulid} gain={current.gain} playbackRate={speed} autoPlay isVolumeInline isHires={isPlayable && isHires} repeat={repeat} audioRef={audioRef} startTimeRef={startTimeRef} isMain={router.pathname === `/media/audio/${current.ulid}`} className={style.player} onEnded={next} onRepeat={toggleRepeat} />
        <div className={style.track}>
          <MiniPlayerButton className={style.prev} onClick={prev}>
            <IconSkipTrack size="20" type="prev" />
          </MiniPlayerButton>
          <MiniPlayerButton className={style.next} onClick={next}>
            <IconSkipTrack size="20" type="next" />
          </MiniPlayerButton>
        </div>
      </div>
    </div>
  )
}
