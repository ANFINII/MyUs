import { useState } from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { videoQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import VideoDetail from './view'

export default function VideoDetailPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')
  const { data } = useSuspenseQuery(videoQuery(ulid))
  const [skipUlid, setSkipUlid] = useState<string>('')

  const handleSkip = (nextUlid: string) => {
    setSkipUlid(nextUlid)
    router.push(`/media/video/${nextUlid}`)
  }

  return <VideoDetail key={ulid} data={data} isSkipped={skipUlid === ulid} onSkip={handleSkip} />
}
