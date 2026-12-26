import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveEnabled } from 'components/hooks/useLiveEnabled'
import Tabs from 'components/parts/Tabs'
import style from './Guide.module.scss'

type MediaKey = 'video' | 'audio' | 'blog' | 'comic' | 'picture' | 'chat'
type ViewKey = 'detail' | 'list'

const MEDIA_KEYS: MediaKey[] = ['video', 'audio', 'blog', 'comic', 'picture', 'chat']

export default function MediaGuide(): React.JSX.Element {
  const { t } = useTranslation()
  const isLiveEnabled = useLiveEnabled()
  const [media, setMedia] = useState<MediaKey>('video')
  const [view, setView] = useState<ViewKey>('detail')

  const items = MEDIA_KEYS.map((key) => ({ key, label: t(`menu.guide.media.${key}.label`) }))
  const facts = Object.values(t(`menu.guide.media.${media}.facts`, { returnObjects: true }))
  const isLive = isLiveEnabled && media === 'video'
  const liveHowto = isLive ? Object.values(t('menu.guide.media.video.liveHowto', { returnObjects: true })) : []
  const liveSpec = isLive ? Object.values(t('menu.guide.media.video.liveSpec', { returnObjects: true })) : []
  const howto = [...Object.values(t(`menu.guide.media.${media}.howto`, { returnObjects: true })), ...liveHowto]
  const spec = [...Object.values(t(`menu.guide.media.${media}.spec`, { returnObjects: true })), ...liveSpec]

  const views: { key: ViewKey; label: string }[] = [
    { key: 'detail', label: t('menu.guide.media.detailView') },
    { key: 'list', label: t('menu.guide.media.listView') },
  ]

  const handleMedia = (key: MediaKey) => {
    setMedia(key)
    setView('detail')
  }

  return (
    <div className={style.media}>
      <Tabs items={items} selected={media} onSelect={handleMedia} />
      <div className={style.media_panel}>
        <div className={style.shot}>
          <div className={style.frame}>
            <img loading="lazy" src={`/image/guide/${media}_${view}.jpg`} alt={`${t(`menu.guide.media.${media}.label`)} ${views.find((v) => v.key === view)?.label}`} width="1208" height="680" />
          </div>
          <div className={style.views}>
            {views.map((v) => (
              <button key={v.key} type="button" aria-pressed={view === v.key} className={style.view} onClick={() => setView(v.key)}>
                {v.label}
              </button>
            ))}
          </div>
        </div>
        <div className={style.info}>
          <span className={style.tag}>{t(`menu.guide.media.${media}.tag`)}</span>
          <h3>{t(`menu.guide.media.${media}.label`)}</h3>
          <p>{t(`menu.guide.media.${media}.lead`)}</p>
          <div className={style.facts}>
            {facts.map((fact) => (
              <div key={fact.label} className={style.fact}>
                <b>{fact.value}</b>
                <span>{fact.label}</span>
              </div>
            ))}
          </div>
          <details className={style.details}>
            <summary>{t('menu.guide.media.howto')}</summary>
            <ul>
              {howto.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </details>
          <details className={style.details}>
            <summary>{t('menu.guide.media.spec')}</summary>
            <ul>
              {spec.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </details>
        </div>
      </div>
    </div>
  )
}
