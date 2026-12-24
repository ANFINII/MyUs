import { useTranslation } from 'react-i18next'
import { Search } from 'types/internal/search'
import cx from 'utils/functions/cx'
import { useUser } from 'components/hooks/useUser'
import Footer from 'components/layout/Footer'
import Meta from 'components/layout/Head/Meta'
import style from './Main.module.scss'

interface Props {
  title?: string
  metaTitle?: string
  type?: 'defalt' | 'table'
  size?: 's' | 'm' | 'l'
  search?: Search
  isHeader?: boolean
  isFooter?: boolean
  isDetail?: boolean
  button?: React.ReactNode
  children: React.ReactNode
}

export default function Main(props: Props): React.JSX.Element {
  const { title, metaTitle, type = 'defalt', size, search, isHeader = true, isFooter = type === 'table', isDetail = false, button, children } = props

  const { t } = useTranslation()
  const { user } = useUser()

  const content = size ? <div className={cx(style.content, style[size])}>{children}</div> : children

  return (
    <main className={cx(style.main, isDetail && style.detail)}>
      <Meta title={metaTitle || title} />
      {type === 'defalt' && (
        <>
          <div className={cx(style.header, !isHeader && style.pc_only)}>
            <div>
              {title && <h1 className={style.title}>{title}</h1>}
              {search?.name && <section className={style.search_message}>{t('search.result', { name: search.name, count: search.count })}</section>}
            </div>
            {button && <div className={style.button}>{button}</div>}
          </div>
          {content}
          {isFooter && <Footer />}
        </>
      )}

      {type === 'table' && (
        <>
          <div className={cx(style.header, !isHeader && style.pc_only)}>
            {title && <h1 className={style.title}>{title}</h1>}
            {button && user.isActive && <div className={style.button}>{button}</div>}
          </div>
          <article className={style.article}>{content}</article>
          {isFooter && <Footer />}
        </>
      )}
    </main>
  )
}
