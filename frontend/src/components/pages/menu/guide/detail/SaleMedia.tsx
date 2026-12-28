import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Tabs from 'components/parts/Tabs'
import style from './Detail.module.scss'

const SALE_MEDIA_KEYS = ['audio', 'blog', 'comic', 'picture', 'chat'] as const
type SaleMediaKey = (typeof SALE_MEDIA_KEYS)[number]

interface Props {
  texts: Record<string, string>
}

export default function SaleMedia(props: Props): React.JSX.Element {
  const { texts } = props

  const { t } = useTranslation()
  const [media, setMedia] = useState<SaleMediaKey>('audio')

  const items = SALE_MEDIA_KEYS.map((key) => ({ key, label: t(`menu.guide.pages.${key}.title`) }))

  return (
    <div className={style.sale_media}>
      <Tabs items={items} selected={media} type="pill" size="s" onSelect={setMedia} />
      <p>{texts[media]}</p>
    </div>
  )
}
