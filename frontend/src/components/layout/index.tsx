import { lazy, Suspense } from 'react'
import cx from 'utils/functions/cx'
import { usePageLoading } from 'components/hooks/usePageLoading'
import { useScrollDirection } from 'components/hooks/useScrollDirection'
import { useScrollbar } from 'components/hooks/useScrollbar'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import { useVideoPip } from 'components/hooks/useVideoPip'
import Header from 'components/layout/Header'
import SearchTagBar from 'components/layout/SearchTagBar'
import SideBar from 'components/layout/SideBar'
import Toast from 'components/parts/Toast'
import MiniPlayer from 'components/widgets/MiniPlayer'
import style from './Layout.module.scss'

const VideoPip = lazy(() => import('components/widgets/VideoPip'))

interface Props {
  children: React.ReactNode
}

export default function Layout(props: Props): React.JSX.Element {
  const { children } = props

  useScrollbar()
  useScrollDirection()
  const { user } = useUser()
  const { loading } = usePageLoading()
  const { toast } = useToast()
  const { pip } = useVideoPip()

  return (
    <div className={cx(style.layout, !user.isSearchTagShown && style.no_search_tag)}>
      <Header loading={loading} />
      <SideBar />
      {user.isSearchTagShown && <SearchTagBar />}
      {children}
      <MiniPlayer />
      {pip && (
        <Suspense fallback={<></>}>
          <VideoPip />
        </Suspense>
      )}
      <Toast {...toast} />
    </div>
  )
}
