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
  count?: string
  search?: Search
  isHeader?: boolean
  isFooter?: boolean
  tabs?: React.ReactNode
  button?: React.ReactNode
  children: React.ReactNode
}

export default function Main(props: Props): React.JSX.Element {
  const { title, metaTitle, type = 'defalt', size, count, search, isHeader = true, isFooter = type === 'table', tabs, button, children } = props

  const { t } = useTranslation()
  const { user } = useUser()

  const content = size ? <div className={cx(style.content, style[size])}>{children}</div> : children

  return (
    <main className={style.main}>
      <Meta title={metaTitle || title} />
      {type === 'defalt' && (
        <>
          <div className={cx(style.header, !isHeader && style.pc_only)}>
            <div className={cx(count && style.with_count)}>
              {title && <h1 className={style.title}>{title}</h1>}
              {count && !search?.name && <section className={style.search_message}>{count}</section>}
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
          <div className={cx(style.header, !!tabs && style.with_tabs, !isHeader && style.pc_only)}>
            {title && <h1 className={style.title}>{title}</h1>}
            {tabs && <div className={style.tabs}>{tabs}</div>}
            {button && user.isActive && <div className={style.button}>{button}</div>}
          </div>
          <article className={style.article}>{content}</article>
          {isFooter && <Footer />}
        </>
      )}
    </main>
  )
}
