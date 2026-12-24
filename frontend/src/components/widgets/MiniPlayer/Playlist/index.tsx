import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { PlaylistOut } from 'api/schema/media/collection/playlist'
import { audioBarColorMap } from 'utils/constants/map'
import { ALL_PLAYLIST } from 'utils/constants/playlist'
import cx from 'utils/functions/cx'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import { useUser } from 'components/hooks/useUser'
import Badge from 'components/parts/Badge'
import ExImage from 'components/parts/ExImage'
import IconPlaylist from 'components/parts/Icon/Playlist'
import SpeedControl from 'components/parts/SpeedControl'
import Tabs from 'components/parts/Tabs'
import Empty from 'components/widgets/Status/Empty'
import TextLink from 'components/widgets/TextLink'
import PlaylistItem from './Item'
import style from './Playlist.module.scss'

interface Props {
  playlists: PlaylistOut[]
  onPlaylist: (ulid: string) => void
  onAllPlay: () => void
}

export default function MiniPlayerPlaylist(props: Props): React.JSX.Element {
  const { playlists, onPlaylist, onAllPlay } = props

  const { t } = useTranslation()
  const { user } = useUser()
  const { queue, index, playlistUlid, speed, isHires, isHiresOnly, isPlayableHires, select, setSpeed, setIsHiresOnly } = useAudioPlayer()

  const hasHires = queue.some(isPlayableHires)
  const isFiltered = isHiresOnly && hasHires
  const audios = queue.map((audio, i) => ({ audio, i })).filter(({ audio }) => !isFiltered || isPlayableHires(audio))

  const filterItems = [
    { key: 'all', label: t('player.filterAll') },
    { key: 'hires', label: t('player.hires') },
  ]

  const playlist = playlists.find((p) => p.ulid === playlistUlid)
  const isAll = playlistUlid === ALL_PLAYLIST
  const total = playlists.reduce((sum, p) => sum + p.count, 0)
  const nowLabel = !playlistUlid ? t('player.playlistOutside') : isAll ? t('player.playlistAllPlay') : (playlist?.title ?? '')

  const handleSpeed = (e: ChangeEvent<HTMLInputElement>) => setSpeed(Number(e.target.value))

  return (
    <div className={style.panel}>
      <div className={style.header}>
        <span className={style.heading}>{t('player.playlistNow')}</span>
        <span className={style.summary}>
          {hasHires && <Tabs items={filterItems} selected={isFiltered ? 'hires' : 'all'} type="pill" size="s" isDark onSelect={(key) => setIsHiresOnly(key === 'hires')} />}
          <span className={cx(style.now, hasHires && style.narrow_hidden)}>
            <Badge label={nowLabel} color="gray" isClear />
            <span>{t('playlist.count', { count: audios.length })}</span>
          </span>
        </span>
      </div>
      <SpeedControl value={speed} color={audioBarColorMap[user.audioBarColor]} className={style.speed} onChange={handleSpeed} />
      <div className={style.body}>
        <div className={style.playlists}>
          {playlists.length > 0 ? (
            <>
              <PlaylistItem
                type="playlist"
                name={t('player.playlistAllPlay')}
                sub={t('player.playlistAllSub', { playlists: playlists.length, count: total })}
                isCurrent={isAll}
                disabled={total === 0}
                thumbnail={<IconPlaylist size="20" />}
                onClick={onAllPlay}
              />
              {playlists.map((p) => (
                <PlaylistItem
                  key={p.ulid}
                  type="playlist"
                  name={p.title}
                  sub={t('playlist.count', { count: p.count })}
                  isCurrent={p.ulid === playlistUlid}
                  thumbnail={p.thumbnail ? <ExImage src={p.thumbnail} width="40" height="40" /> : <IconPlaylist size="20" />}
                  onClick={() => onPlaylist(p.ulid)}
                />
              ))}
            </>
          ) : (
            <Empty content={t('playlist.empty')} className={style.empty} />
          )}
        </div>
        <div className={style.audios}>
          {audios.map(({ audio, i }, position) => (
            <PlaylistItem key={audio.ulid} type="audio" name={audio.title} sub={audio.channel.name} isCurrent={i === index} isHires={isPlayableHires(audio)} isHiresPlaying={i === index && isHires && isPlayableHires(audio)} number={position + 1} onClick={() => select(i)} />
          ))}
        </div>
      </div>
      <div className={style.footer}>
        <span>{t('player.playlistHint')}</span>
        {playlistUlid && !isAll && <TextLink href={`/userpage/playlist/${playlistUlid}`}>{t('player.playlistAll')}</TextLink>}
      </div>
    </div>
  )
}
