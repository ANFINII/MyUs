import { lazy, Suspense, useState } from 'react'
import { getIsSideBar, saveIsSideBar } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { usePageLoading } from 'components/hooks/usePageLoading'
import { useRouter } from 'components/hooks/useRouter'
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
import NoticeToast from 'components/widgets/NoticeToast'
import style from './Layout.module.scss'

const VideoPip = lazy(() => import('components/widgets/VideoPip'))

const MEDIA_DETAIL_PATTERN = /^\/media\/(video|audio|blog|comic|picture|chat)\/[^/]+/

interface Props {
  children: React.ReactNode
}

export default function Layout(props: Props): React.JSX.Element {
  const { children } = props

  useScrollbar()
  useScrollDirection()
  const router = useRouter()
  const { user } = useUser()
  const { loading } = usePageLoading()
  const { toast } = useToast()
  const { pip } = useVideoPip()
  const [isSideBar, setIsSideBar] = useState<boolean>(getIsSideBar)

  const handleSideBar = () => {
    saveIsSideBar(!isSideBar)
    setIsSideBar(!isSideBar)
  }

  const isMediaDetail = MEDIA_DETAIL_PATTERN.test(router.pathname)

  return (
    <div className={cx(style.layout, !user.isSearchTagShown && style.no_search_tag, !isSideBar && style.no_sidebar, isMediaDetail && style.media_detail)}>
      <div className={style.header}>
        <Header loading={loading} isSideBar={isSideBar} onSideBar={handleSideBar} />
      </div>
      <SideBar isOpen={isSideBar} onClose={handleSideBar} />
      {user.isSearchTagShown && (
        <div className={style.search_tag}>
          <SearchTagBar />
        </div>
      )}
      {children}
      <MiniPlayer />
      {pip && (
        <Suspense fallback={<></>}>
          <VideoPip />
        </Suspense>
      )}
      <Toast {...toast} />
      <NoticeToast />
    </div>
  )
}
