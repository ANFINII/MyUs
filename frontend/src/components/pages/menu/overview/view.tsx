import { useTranslation } from 'react-i18next'
import Main from 'components/layout/Main'
import SideTable from 'components/widgets/Table/Side'

const items = ['myus', 'video', 'audio', 'blog', 'comic', 'picture', 'chat', 'quip', 'channel', 'series', 'playlist', 'membership', 'mypage', 'follow', 'searchTag', 'manage'] as const

export default function Overview(): React.JSX.Element {
  const { t } = useTranslation()

  const rows = items.map((item) => ({ label: t(`menu.overview.${item}.label`), content: t(`menu.overview.${item}.content`) }))

  return (
    <Main title={t('menu.overview.title')} type="table" size="l">
      <SideTable rows={rows} />
    </Main>
  )
}
