import { useState } from 'react'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { chatQuery, globalAdvertisesQuery } from 'lib/query/options'
import { metaTitle } from 'utils/functions/common'
import { useNavResize } from 'components/hooks/useNavResize'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import MediaDetail from 'components/widgets/Media/Detail'
import SectionNav from 'components/widgets/Message/SectionNav'
import ChatDetail from './view'
import style from './Detail.module.scss'

export default function ChatDetailPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')
  const threadUlid = String(router.query.messageUlid ?? '')
  const focusUlid = String(router.query.focusUlid ?? '')

  const { navRef, handleNav, handleResize } = useNavResize()
  const globalAdvertises = useQuery(globalAdvertisesQuery(false))
  const { data } = useSuspenseQuery(chatQuery(ulid))
  const [isContent, setIsContent] = useState<boolean>(!!globalAdvertises.data?.isAdvertise && globalAdvertises.data.items.length > 0)
  const [isContentExpand, setIsContentExpand] = useState<boolean>(false)
  const [isDrawer, setIsDrawer] = useState<boolean>(false)

  const { detail, list } = data

  const handleDrawer = () => setIsDrawer(!isDrawer)
  const handleContent = () => setIsContent(!isContent)
  const handleContentExpand = () => setIsContentExpand(!isContentExpand)

  return (
    <Main metaTitle={metaTitle(detail.title, detail.channel.name)}>
      <MediaDetail isPublished={detail.isPublished}>
        <div className={style.chat_section}>
          <div className={style.body_row}>
            <SectionNav navRef={navRef} ulid={detail.ulid} list={list} isDrawer={isDrawer} onNav={handleNav} onDrawer={handleDrawer} onResize={handleResize} />
            <ChatDetail
              key={`${ulid}${detail.isPurchased}`}
              data={data}
              threadUlid={threadUlid}
              focusUlid={focusUlid}
              isContent={isContent}
              isContentExpand={isContentExpand}
              onDrawer={handleDrawer}
              onContent={handleContent}
              onContentExpand={handleContentExpand}
            />
          </div>
        </div>
      </MediaDetail>
    </Main>
  )
}
