import { useTranslation } from 'react-i18next'
import Main from 'components/layout/Main'
import Link from 'components/parts/Link'
import SideTable from 'components/widgets/Table/Side'
import style from './Overview.module.scss'

const items = ['myus', 'video', 'audio', 'blog', 'comic', 'picture', 'chat', 'channel', 'playlist', 'mypage', 'follow', 'searchTag', 'manage'] as const

export default function Overview(): React.JSX.Element {
  const { t } = useTranslation()

  const rows = items.map((item) => ({ label: t(`menu.overview.${item}.label`), content: t(`menu.overview.${item}.content`) }))

  return (
    <Main title={t('menu.overview.title')} type="table" size="l">
      <Link href="/menu/guide" className={style.guide}>
        <span>{t('menu.guide.heading')}</span>
        <span className={style.guide_link}>{t('menu.overview.guide')}</span>
      </Link>
      <SideTable rows={rows} />
    </Main>
  )
}
