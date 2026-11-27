import { lazy, Suspense, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { globalAdsQuery } from 'lib/query/options'
import { Advertise } from 'types/internal/advertise'
import { VideoDetails } from 'types/internal/media/output'
import { MediaPath } from 'utils/constants/enum'
import { sceneUrl } from 'utils/functions/media/video'
import Main from 'components/layout/Main'
import ExImage from 'components/parts/ExImage'
import AdvertiseVideo from 'components/widgets/AdvertiseVideo'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import style from './Detail.module.scss'

const VideoPlayer = lazy(() => import('components/widgets/Video'))

interface Props {
  data: VideoDetails
}

export default function VideoDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { image, video, isPublished, ...other } = detail

  const globalAds = useQuery(globalAdsQuery(true))
  const videoAd = detail.isAdShown && globalAds.data?.isAdvertise ? (globalAds.data.items.find((item) => item.video !== '') ?? null) : null
  const [isAutoplay, setIsAutoplay] = useState<boolean>(false)
  const [advertise, setAdvertise] = useState<Advertise | null>(videoAd)

  const handleAdEnd = () => {
    setAdvertise(null)
    setIsAutoplay(true)
  }

  const renderBreak = videoAd ? (onEnd: () => void) => <AdvertiseVideo item={videoAd} onEnd={onEnd} /> : undefined

  return (
    <Main metaTitle="Video">
      <MediaDetail isPublished={isPublished}>
        <div className={style.media_detail_video}>
          <div className={style.contents}>
            {advertise !== null ? (
              <AdvertiseVideo item={advertise} onEnd={handleAdEnd} />
            ) : (
              <Suspense fallback={<ExImage src={image} />}>
                <VideoPlayer src={video} poster={image} ulid={other.ulid} scene={sceneUrl(video)} autoPlay={isAutoplay} renderBreak={renderBreak} />
              </Suspense>
            )}
          </div>
        </div>
        <MediaDetailCommon media={{ mediaPath: MediaPath.Video, ...other }} list={list} series={series} />
      </MediaDetail>
    </Main>
  )
}
