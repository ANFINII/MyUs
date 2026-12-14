import { useTranslation } from 'react-i18next'
import { PlaylistOut } from 'api/schema/media/collection/playlist'
import { ALL_PLAYLIST } from 'utils/constants/playlist'
import cx from 'utils/functions/cx'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import Badge from 'components/parts/Badge'
import ExImage from 'components/parts/ExImage'
import IconPlaylist from 'components/parts/Icon/Playlist'
import Empty from 'components/widgets/Status/Empty'
import TextLink from 'components/widgets/TextLink'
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
          <Badge label={nowLabel} color="dark" />
          <span>{t('playlist.count', { count: queue.length })}</span>
        </span>
      </div>
      <div className={style.body}>
        <div className={style.playlists}>
          {playlists.length > 0 ? (
            <>
              <button type="button" className={cx(style.item, style.all, isAll && style.current)} disabled={total === 0} onClick={onAllPlay}>
                <div className={style.thumbnail}>
                  <IconPlaylist size="20" />
                </div>
                <div className={style.text}>
                  <span className={style.name}>{t('player.playlistAllPlay')}</span>
                  <span className={style.sub}>{t('player.playlistAllSub', { playlists: playlists.length, count: total })}</span>
                </div>
              </button>
              {playlists.map((p) => (
                <button key={p.ulid} type="button" className={cx(style.item, p.ulid === playlistUlid && style.current)} onClick={() => onPlaylist(p.ulid)}>
                <div className={style.thumbnail}>{p.thumbnail ? <ExImage src={p.thumbnail} width="40" height="40" /> : <IconPlaylist size="20" />}</div>
                <div className={style.text}>
                  <span className={style.name}>{p.title}</span>
                  <span className={style.sub}>{t('playlist.count', { count: p.count })}</span>
                </div>
                </button>
              ))}
            </>
          ) : (
            <Empty content={t('playlist.empty')} className={style.empty} />
          )}
        </div>
        <div className={style.audios}>
          {queue.map((audio, i) => (
            <button key={audio.ulid} type="button" className={cx(style.item, i === index && style.current)} onClick={() => select(i)}>
              {i === index ? (
                <span className={style.equalizer}>
                  <i />
                  <i />
                  <i />
                </span>
              ) : (
                <span className={style.number}>{i + 1}</span>
              )}
              <div className={style.text}>
                <span className={style.name}>{audio.title}</span>
                <span className={style.sub}>{audio.channel.name}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
      <div className={style.footer}>
        <span>{t('player.playlistHint')}</span>
        {playlistUlid && !isAll && (
          <TextLink href={`/userpage/playlist/${playlistUlid}`}>{t('player.playlistAll')}</TextLink>
        )}
      </div>
    </div>
  )
}
