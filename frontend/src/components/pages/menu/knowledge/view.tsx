import { useTranslation } from 'react-i18next'
import Main from 'components/layout/Main'
import Link from 'components/parts/Link'
import SideTable from 'components/widgets/Table/Side'
import style from './Knowledge.module.scss'

const items = ['myus', 'video', 'audio', 'blog', 'comic', 'picture', 'chat', 'channel', 'playlist', 'mypage', 'follow', 'searchTag', 'manage'] as const

export default function Knowledge(): React.JSX.Element {
  const { t } = useTranslation()

  const rows = items.map((item) => ({ label: t(`menu.knowledge.${item}.label`), content: t(`menu.knowledge.${item}.content`) }))

  return (
    <Main title={t('menu.knowledge.title')} type="table" size="l">
      <Link href="/menu/guide" className={style.guide}>
        <span>{t('menu.guide.heading')}</span>
        <span className={style.guide_link}>{t('menu.knowledge.guide')}</span>
      </Link>
      <SideTable rows={rows} />
    </Main>
  )
}
