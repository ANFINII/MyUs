import { useTranslation } from 'react-i18next'
import GuideTable from './GuideTable'
import style from './Detail.module.scss'

const PRICE_ROWS = [
  { key: 'hires', media: 'audio' },
  { key: 'blog', media: 'blog' },
  { key: 'comic', media: 'comic' },
  { key: 'picture', media: 'picture' },
  { key: 'chat', media: 'chat' },
  { key: 'membership', media: 'all' },
] as const

export default function PriceTable(): React.JSX.Element {
  const { t } = useTranslation()

  const head = [t('menu.guide.support.table.what'), t('menu.guide.support.table.media'), t('menu.guide.support.table.can'), t('menu.guide.support.table.price')]

  const rows = PRICE_ROWS.map(({ key, media }) => [
    t(`menu.guide.support.rows.${key}.what`),
    media === 'all' ? t('menu.guide.support.table.allMedia') : t(`menu.guide.pages.${media}.title`),
    t(`menu.guide.support.rows.${key}.can`),
    t(`menu.guide.support.rows.${key}.price`),
  ])

  return (
    <div className={style.price}>
      <GuideTable head={head} rows={rows} />
    </div>
  )
}
