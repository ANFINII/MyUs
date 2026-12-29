import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { globalAdvertisesQuery } from 'lib/query/options'
import { ChatDetailsOut } from 'api/schema/media'
import { metaTitle } from 'utils/functions/common'
import { useNavResize } from 'components/hooks/useNavResize'
import Main from 'components/layout/Main'
import MediaDetail from 'components/widgets/Media/Detail'
import SectionNav from 'components/widgets/Message/SectionNav'
import ChatRoom from './Room'
import style from './Detail.module.scss'

interface Props {
  data: ChatDetailsOut
  threadUlid: string
  focusUlid: string
}

export default function ChatDetail(props: Props): React.JSX.Element {
  const { data, threadUlid, focusUlid } = props
  const { detail, list } = data

  const { navRef, handleNav, handleResize } = useNavResize()
  const globalAdvertises = useQuery(globalAdvertisesQuery(false))
  const [isContent, setIsContent] = useState<boolean>(!!globalAdvertises.data?.isAdvertise && globalAdvertises.data.items.length > 0)
  const [isContentExpand, setIsContentExpand] = useState<boolean>(false)
  const [isSlide, setIsSlide] = useState<boolean>(true)
  const [isDrawer, setIsDrawer] = useState<boolean>(false)

  const handleDrawer = () => setIsDrawer(!isDrawer)
  const handleContentExpand = () => setIsContentExpand(!isContentExpand)

  const handleSelect = () => {
    setIsDrawer(false)
    setIsSlide(false)
  }

  const handleContent = () => {
    setIsSlide(true)
    setIsContent(!isContent)
  }

  return (
    <Main metaTitle={metaTitle(detail.title, detail.channel.name)}>
      <MediaDetail isPublished={detail.isPublished}>
        <div className={style.chat_section}>
          <div className={style.body_row}>
            <SectionNav navRef={navRef} ulid={detail.ulid} list={list} isDrawer={isDrawer} onNav={handleNav} onDrawer={handleDrawer} onSelect={handleSelect} onResize={handleResize} />
            <ChatRoom
              key={`${detail.ulid}${detail.isPurchased}`}
              data={data}
              threadUlid={threadUlid}
              focusUlid={focusUlid}
              isContent={isContent}
              isContentExpand={isContentExpand}
              isSlide={isSlide}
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
