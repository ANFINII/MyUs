import { lazy, Suspense, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { globalAdvertisesQuery } from 'lib/query/options'
import { Advertise } from 'types/internal/advertise'
import { VideoDetailOut } from 'types/internal/media/output'
import { MediaPath } from 'utils/constants/enum'
import { sceneUrl } from 'utils/functions/media/video'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Divide from 'components/parts/Divide'
import ExImage from 'components/parts/ExImage'
import AdvertiseVideo from 'components/widgets/AdvertiseVideo'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'

const VideoPlayer = lazy(() => import('components/widgets/Video'))

interface Props {
  data: VideoDetailOut
}

export default function VideoDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { image, video, publish, ...other } = detail

  const { toast, handleToast } = useToast()
  const globalAdvertises = useQuery(globalAdvertisesQuery(detail.categoryUlid))
  const videoAdvertise = detail.isAdvertise && globalAdvertises.data?.isAdvertise ? (globalAdvertises.data.items.find((item) => item.video !== '') ?? null) : null
  const [advertise, setAdvertise] = useState<Advertise | null>(videoAdvertise)
  const [isAutoplay, setIsAutoplay] = useState<boolean>(false)

  const handleAdvertiseEnd = () => {
    setAdvertise(null)
    setIsAutoplay(true)
  }

  const renderBreak = videoAdvertise ? (onEnd: () => void) => <AdvertiseVideo item={videoAdvertise} onEnd={onEnd} /> : undefined

  return (
    <Main metaTitle="Video" toast={toast}>
      <MediaDetail publish={publish}>
        <div className="media_detail_video">
          <div className="media_detail_contents">
            {advertise !== null ? (
              <AdvertiseVideo item={advertise} onEnd={handleAdvertiseEnd} />
            ) : (
              <Suspense fallback={<ExImage src={image} />}>
                <VideoPlayer src={video} poster={image} ulid={other.ulid} scene={sceneUrl(video)} autoPlay={isAutoplay} renderBreak={renderBreak} />
              </Suspense>
            )}
          </div>
        </div>
        <Divide />
        <MediaDetailCommon media={{ mediaPath: MediaPath.Video, ...other }} list={list} series={series} handleToast={handleToast} />
      </MediaDetail>
    </Main>
  )
}
