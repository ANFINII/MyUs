import { useState } from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { videoQuery } from 'lib/query/options'
import { VideoType } from 'utils/constants/enum'
import { useRouter } from 'components/hooks/useRouter'
import ShortDetailPage from './Short'
import VideoDetail from './view'

export default function VideoDetailPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')
  const { data } = useSuspenseQuery(videoQuery(ulid))
  const [autoPlayUlid, setAutoPlayUlid] = useState<string>('')

  const handleSelect = (nextUlid: string) => {
    setAutoPlayUlid(nextUlid)
    router.push(`/media/video/${nextUlid}`)
  }

  if (data.detail.type === VideoType.Short) return <ShortDetailPage ulid={ulid} title={data.detail.title} />

  return <VideoDetail key={ulid} data={data} isAutoPlay={autoPlayUlid === ulid} onSelect={handleSelect} />
}
