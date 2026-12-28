import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import GuideShot from './Shot'
import style from './Detail.module.scss'

const VIEW_KEYS = ['detail', 'list'] as const
type ViewKey = (typeof VIEW_KEYS)[number]

interface Props {
  media: 'video' | 'audio' | 'blog' | 'comic' | 'picture' | 'chat'
}

export default function MediaShot(props: Props): React.JSX.Element {
  const { media } = props

  const { t } = useTranslation()
  const [view, setView] = useState<ViewKey>('detail')

  const facts = Object.values(t(`menu.guide.media.${media}.facts`, { returnObjects: true }))
  const viewLabels: Record<ViewKey, string> = { detail: t('menu.guide.media.detailView'), list: t('menu.guide.media.listView') }

  return (
    <div className={style.media}>
      <GuideShot src={`/image/guide/${media}_${view}.jpg`} alt={`${t(`menu.guide.pages.${media}.title`)} ${viewLabels[view]}`} width="1208" height="680" />
      <div className={style.views}>
        {VIEW_KEYS.map((key) => (
          <button key={key} type="button" aria-pressed={view === key} className={style.view} onClick={() => setView(key)}>
            {viewLabels[key]}
          </button>
        ))}
      </div>
      <div className={style.facts}>
        {facts.map((fact) => (
          <div key={fact.label} className={style.fact}>
            <b>{fact.value}</b>
            <span>{fact.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
