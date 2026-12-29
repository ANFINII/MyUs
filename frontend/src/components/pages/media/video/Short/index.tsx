import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { videoQuery } from 'lib/query/options'
import { viewSource } from 'lib/source'
import { postMediaView } from 'api/internal/media/common'
import { VideoOut } from 'api/schema/media'
import { MediaType } from 'utils/constants/enum'
import { videoPath } from 'utils/functions/media/video'
import { useRouter } from 'components/hooks/useRouter'
import ShortItem from './Item'
import style from './Short.module.scss'

interface Props {
  items: VideoOut[]
  target: string
}

export default function ShortFeed(props: Props): React.JSX.Element {
  const { items, target } = props

  const router = useRouter()
  const [first] = useState<string>(target)
  const [activeKey, setActiveKey] = useState<string>('')
  const [activeUlid, setActiveUlid] = useState<string>('')
  const [swaps, setSwaps] = useState<Record<string, VideoOut>>({})
  const [isMuted, setIsMuted] = useState<boolean>(true)
  const [openUlid, setOpenUlid] = useState<string>('')
  const [viewed] = useState<Set<string>>(() => new Set())

  const index = items.findIndex((item) => item.ulid === first)
  const { data } = useQuery({ ...videoQuery(first), enabled: index === -1 })
  const head = data?.detail
  const list = index === -1 ? [...(head ? [head] : []), ...items] : [...items.slice(index), ...items.slice(0, index)]

  const handleMute = (value: boolean) => setIsMuted(value)
  const handleOpen = (ulid: string) => setOpenUlid(ulid)

  const handleSelect = (key: string) => (item: VideoOut) => {
    setSwaps((prev) => ({ ...prev, [key]: item }))
    setOpenUlid('')
  }

  const handleActive = (key: string) => (ulid: string) => {
    if (key === activeKey && ulid === activeUlid) return
    setActiveKey(key)
    setActiveUlid(ulid)
    setOpenUlid('')
    const { search, sort, page } = router.query
    router.replace(videoPath(ulid, { search, sort, page }))
    if (viewed.has(ulid)) return
    viewed.add(ulid)
    postMediaView({ ulid, mediaType: MediaType.Video, source: viewSource() })
  }

  if (index === -1 && !data) return <></>

  return (
    <div className={style.feed}>
      {list.map((entry) => {
        const item = swaps[entry.ulid] ?? entry

        return (
          <ShortItem
            key={entry.ulid}
            item={item}
            isActive={entry.ulid === activeKey}
            isOpen={item.ulid === openUlid}
            isMuted={isMuted}
            onMute={handleMute}
            onActive={handleActive(entry.ulid)}
            onSelect={handleSelect(entry.ulid)}
            onOpen={handleOpen}
          />
        )
      })}
    </div>
  )
}
