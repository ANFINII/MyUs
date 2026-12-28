import { useTranslation } from 'react-i18next'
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

  return (
    <div className={style.price_box}>
      <table className={style.price}>
        <thead>
          <tr>
            <th>{t('menu.guide.support.table.what')}</th>
            <th>{t('menu.guide.support.table.media')}</th>
            <th>{t('menu.guide.support.table.can')}</th>
            <th>{t('menu.guide.support.table.price')}</th>
          </tr>
        </thead>
        <tbody>
          {PRICE_ROWS.map(({ key, media }) => (
            <tr key={key}>
              <td>{t(`menu.guide.support.rows.${key}.what`)}</td>
              <td>{media === 'all' ? t('menu.guide.support.table.allMedia') : t(`menu.guide.pages.${media}.title`)}</td>
              <td>{t(`menu.guide.support.rows.${key}.can`)}</td>
              <td>{t(`menu.guide.support.rows.${key}.price`)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
