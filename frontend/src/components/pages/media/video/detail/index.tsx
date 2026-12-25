import { useState } from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { videoQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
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

  return <VideoDetail key={ulid} data={data} isAutoPlay={autoPlayUlid === ulid} onSelect={handleSelect} />
}
