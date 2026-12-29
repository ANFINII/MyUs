import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { videoQuery } from 'lib/query/options'
import { viewSource } from 'lib/source'
import { postMediaView } from 'api/internal/media/common'
import { VideoOut } from 'api/schema/media'
import { MediaType } from 'utils/constants/enum'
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
  const [activeUlid, setActiveUlid] = useState<string>('')
  const [isMuted, setIsMuted] = useState<boolean>(true)
  const [openUlid, setOpenUlid] = useState<string>('')
  const [viewed] = useState<Set<string>>(() => new Set())

  const found = items.find((item) => item.ulid === first)
  const { data } = useQuery({ ...videoQuery(first), enabled: first !== '' && !found })
  const head = found ?? data?.detail
  const list = [...(head ? [head] : []), ...items.filter((item) => item.ulid !== first)]

  const handleMute = (value: boolean) => setIsMuted(value)
  const handleOpen = (ulid: string) => setOpenUlid(ulid)

  const handleActive = (ulid: string) => {
    if (ulid === activeUlid) return
    setActiveUlid(ulid)
    setOpenUlid('')
    router.replace({ pathname: router.pathname, query: { ...router.query, video: ulid } })
    if (viewed.has(ulid)) return
    viewed.add(ulid)
    postMediaView({ ulid, mediaType: MediaType.Video, source: viewSource() })
  }

  if (first !== '' && !found && !data) return <></>

  return (
    <div className={style.feed}>
      {list.map((item) => (
        <ShortItem key={item.ulid} item={item} isActive={item.ulid === activeUlid} isOpen={item.ulid === openUlid} isMuted={isMuted} onMute={handleMute} onActive={handleActive} onOpen={handleOpen} />
      ))}
    </div>
  )
}
