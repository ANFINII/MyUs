import { useTranslation } from 'react-i18next'
import { PlaylistOut } from 'api/schema/media/collection/playlist'
import { ALL_PLAYLIST } from 'utils/constants/playlist'
import cx from 'utils/functions/cx'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import ExImage from 'components/parts/ExImage'
import IconPlaylist from 'components/parts/Icon/Playlist'
import IconShuffle from 'components/parts/Icon/Shuffle'
import Empty from 'components/widgets/Status/Empty'
import TextLink from 'components/widgets/TextLink'
import style from './Playlist.module.scss'

interface Props {
  playlists: PlaylistOut[]
  onPlaylist: (ulid: string) => void
  onShuffle: (ulid: string) => void
  onShuffleAll: () => void
}

export default function MiniPlayerPlaylist(props: Props): React.JSX.Element {
  const { playlists, onPlaylist, onShuffle, onShuffleAll } = props

  const { t } = useTranslation()
  const { queue, index, playlistUlid, select } = useAudioPlayer()

  const playlist = playlists.find((p) => p.ulid === playlistUlid)
  const isAll = playlistUlid === ALL_PLAYLIST
  const total = playlists.reduce((sum, p) => sum + p.count, 0)

  return (
    <div className={style.panel}>
      <div className={style.header}>
        <span className={style.heading}>{t('player.playlistNow')}</span>
        <span className={style.summary}>
          {playlistUlid ? <span>{isAll ? t('player.shuffleAll') : playlist?.title}</span> : <span className={style.outside}>{t('player.playlistOutside')}</span>}
          <span>{t('playlist.count', { count: queue.length })}</span>
        </span>
      </div>
      <div className={style.body}>
        <div className={style.playlists}>
          {playlists.length > 0 ? (
            <>
              <button type="button" className={cx(style.item, style.all, isAll && style.current)} disabled={total === 0} onClick={onShuffleAll}>
                <div className={style.thumbnail}>
                  <IconShuffle size="20" />
                </div>
                <div className={style.text}>
                  <span className={style.name}>{t('player.shuffleAll')}</span>
                  <span className={style.sub}>{t('player.shuffleAllSub', { playlists: playlists.length, count: total })}</span>
                </div>
              </button>
              {playlists.map((p) => (
                <div key={p.ulid} className={style.line}>
                  <button type="button" className={cx(style.item, p.ulid === playlistUlid && style.current)} onClick={() => onPlaylist(p.ulid)}>
                    <div className={style.thumbnail}>{p.thumbnail ? <ExImage src={p.thumbnail} width="40" height="40" /> : <IconPlaylist size="20" />}</div>
                    <div className={style.text}>
                      <span className={style.name}>{p.title}</span>
                      <span className={style.sub}>{t('playlist.count', { count: p.count })}</span>
                    </div>
                  </button>
                  <button type="button" title={t('playlist.playShuffle')} className={style.shuffle} disabled={p.count === 0} onClick={() => onShuffle(p.ulid)}>
                    <IconShuffle size="14" />
                  </button>
                </div>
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
