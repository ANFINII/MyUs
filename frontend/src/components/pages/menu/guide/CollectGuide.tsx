import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import style from './Guide.module.scss'

const COLLECT_KEYS = ['channel', 'series', 'playlist'] as const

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
          <div className={style.nest_series}>
            <div className={style.nest_label}>
              <b>{t('menu.guide.collect.series.title')}</b>
              <span>{t('menu.guide.collect.series.role')}</span>
            </div>
            <img loading="lazy" src="/image/guide/collect_series.png" alt="" className={style.shot} />
          </div>
        </div>
        <div className={style.nest_playlist}>
          <div className={style.nest_label}>
            <b>{t('menu.guide.collect.playlist.title')}</b>
            <span>{t('menu.guide.collect.nest.collector')}</span>
          </div>
          <img loading="lazy" src="/image/guide/collect_playlist.jpg" alt="" className={style.shot} />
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

      <details className={style.details}>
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
