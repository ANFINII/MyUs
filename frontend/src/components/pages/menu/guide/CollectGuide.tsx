import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import style from './Guide.module.scss'

const COLLECT_KEYS = ['channel', 'series', 'playlist'] as const
const SERIES = [
  { key: 'comic', caption: 'episode', images: ['1036', '1039', '1040'] },
  { key: 'album', caption: 'track', images: ['1043', '1022', '174'] },
] as const
const SINGLE_IMAGES = ['40', '1003'] as const
const TRACKS = [
  { key: 't1', image: '1022', channel: 'Aoi Sound' },
  { key: 't2', image: '1025', channel: 'Mori Works' },
  { key: 't3', image: '659', channel: 'Nagi Note' },
  { key: 't4', image: '1043', channel: 'Aoi Sound' },
] as const

const thumb = (id: string): string => `/image/guide/collect_${id}.jpg`

export default function CollectGuide(): React.JSX.Element {
  const { t } = useTranslation()

  return (
    <div className={style.collect}>
      <div className={style.nest}>
        <div className={style.nest_channel}>
          <div className={style.nest_label}>
            <b>{t('menu.guide.collect.channel.title')}</b>
            <span>{t('menu.guide.collect.channel.role')}</span>
          </div>
          {SERIES.map((series) => (
            <div key={series.key} className={style.nest_series}>
              <div className={style.nest_label}>
                <b>{t('menu.guide.collect.series.title')}</b>
                <span>{t(`menu.guide.collect.nest.${series.key}`)}</span>
              </div>
              <div className={style.tiles}>
                {series.images.map((id, index) => (
                  <figure key={id}>
                    <img src={thumb(id)} alt="" />
                    <figcaption>{t(`menu.guide.collect.nest.${series.caption}`, { count: index + 1 })}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          ))}
          <div className={style.tiles}>
            {SINGLE_IMAGES.map((id) => (
              <figure key={id}>
                <img src={thumb(id)} alt="" />
                <figcaption>{t('menu.guide.collect.nest.single')}</figcaption>
              </figure>
            ))}
          </div>
        </div>
        <div className={style.nest_playlist}>
          <div className={style.nest_label}>
            <b>{t('menu.guide.collect.playlist.title')}</b>
            <span>{t('menu.guide.collect.nest.collector')}</span>
          </div>
          <ol>
            {TRACKS.map((track) => (
              <li key={track.key}>
                <img src={thumb(track.image)} alt="" />
                <span>
                  <b>{t(`menu.guide.collect.nest.tracks.${track.key}`)}</b>
                  <small>{track.channel}</small>
                </span>
              </li>
            ))}
          </ol>
          <p>{t('menu.guide.collect.nest.note')}</p>
        </div>
      </div>

      <div className={style.col_notes}>
        {COLLECT_KEYS.map((key) => (
          <div key={key} className={cx(style.col_note, style[key])}>
            <h3>
              {t(`menu.guide.collect.${key}.title`)}
              <small>{t(`menu.guide.collect.${key}.who`)}</small>
            </h3>
            <p>{t(`menu.guide.collect.${key}.text`)}</p>
          </div>
        ))}
      </div>

      <details className={cx(style.details, style.all_spec)}>
        <summary>{t('menu.guide.collect.detail')}</summary>
        <div className={style.spec_cols}>
          {COLLECT_KEYS.map((key) => (
            <div key={key} className={style[key]}>
              <h4>{t(`menu.guide.collect.${key}.title`)}</h4>
              <ul>
                {Object.values(t(`menu.guide.collect.${key}.items`, { returnObjects: true })).map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </details>
    </div>
  )
}
