import { useTranslation } from 'react-i18next'
import { PlaylistOut } from 'api/schema/media/collection/playlist'
import { ALL_PLAYLIST } from 'utils/constants/playlist'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import Badge from 'components/parts/Badge'
import ExImage from 'components/parts/ExImage'
import IconPlaylist from 'components/parts/Icon/Playlist'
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
  const { queue, index, playlistUlid, select } = useAudioPlayer()

  const playlist = playlists.find((p) => p.ulid === playlistUlid)
  const isAll = playlistUlid === ALL_PLAYLIST
  const total = playlists.reduce((sum, p) => sum + p.count, 0)
  const nowLabel = !playlistUlid ? t('player.playlistOutside') : isAll ? t('player.playlistAllPlay') : (playlist?.title ?? '')

  return (
    <div className={style.panel}>
      <div className={style.header}>
        <span className={style.heading}>{t('player.playlistNow')}</span>
        <span className={style.summary}>
          <Badge label={nowLabel} color="dark" isTransparent />
          <span>{t('playlist.count', { count: queue.length })}</span>
        </span>
      </div>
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
          {queue.map((audio, i) => (
            <PlaylistItem key={audio.ulid} type="audio" name={audio.title} sub={audio.channel.name} isCurrent={i === index} number={i + 1} onClick={() => select(i)} />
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
