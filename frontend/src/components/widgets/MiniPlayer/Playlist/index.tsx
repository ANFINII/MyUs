import { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { PlaylistOut } from 'api/schema/media/collection/playlist'
import cx from 'utils/functions/cx'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import ExImage from 'components/parts/ExImage'
import IconPlaylist from 'components/parts/Icon/Playlist'
import Link from 'components/parts/Link'
import Empty from 'components/widgets/Status/Empty'
import style from './Playlist.module.scss'

interface Props {
  ref: RefObject<HTMLDivElement | null>
  playlists: PlaylistOut[]
  onPlaylist: (ulid: string) => void
}

export default function MiniPlayerPlaylist(props: Props): React.JSX.Element {
  const { ref, playlists, onPlaylist } = props

  const { t } = useTranslation()
  const { queue, index, playlistUlid, select } = useAudioPlayer()

  const playlist = playlists.find((p) => p.ulid === playlistUlid)

  return (
    <div ref={ref} className={style.panel}>
      <div className={style.header}>
        <span className={style.heading}>{t('player.playlistNow')}</span>
        <span className={style.summary}>
          {playlist && <span>{playlist.title}</span>}
          <span>{t('playlist.count', { count: queue.length })}</span>
        </span>
      </div>
      <div className={style.body}>
        <div className={style.playlists}>
          {playlists.length > 0 ? (
            playlists.map((p) => (
              <button key={p.ulid} type="button" className={cx(style.item, p.ulid === playlistUlid && style.current)} onClick={() => onPlaylist(p.ulid)}>
                <div className={style.thumbnail}>{p.thumbnail ? <ExImage src={p.thumbnail} width="40" height="40" /> : <IconPlaylist size="20" />}</div>
                <div className={style.text}>
                  <span className={style.name}>{p.title}</span>
                  <span className={style.sub}>{t('playlist.count', { count: p.count })}</span>
                </div>
              </button>
            ))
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
        {playlistUlid && (
          <Link href={`/userpage/playlist/${playlistUlid}`} className={style.link}>
            {t('player.playlistAll', { count: queue.length })}
          </Link>
        )}
      </div>
    </div>
  )
}
