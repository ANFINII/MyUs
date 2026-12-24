import { lazy, Suspense, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { globalAdvertisesQuery } from 'lib/query/options'
import { AdvertiseOut } from 'api/schema/advertise'
import { VideoDetailsOut } from 'api/schema/media'
import { MediaPath } from 'utils/constants/enum'
import { metaTitle } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { isMemberLocked } from 'utils/functions/media/common'
import { sceneUrl } from 'utils/functions/media/video'
import Main from 'components/layout/Main'
import ExImage from 'components/parts/ExImage'
import AdvertiseVideo from 'components/widgets/AdvertiseVideo'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import MediaDetailPin from 'components/widgets/Media/Detail/Pin'
import style from './Detail.module.scss'

const loadVideoPlayer = () => import('components/widgets/Video')
const VideoPlayer = lazy(loadVideoPlayer)

loadVideoPlayer()

interface Props {
  data: VideoDetailsOut
}

export default function VideoDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { thumbnail, video, isPublished, ...other } = detail

  const globalAdvertises = useQuery(globalAdvertisesQuery(true))

  const videoAd = globalAdvertises.data?.isAdvertise ? (globalAdvertises.data.items.find((item) => item.video !== '') ?? null) : null

  const [isAutoplay, setIsAutoplay] = useState<boolean>(false)
  const [isTheater, setIsTheater] = useState<boolean>(false)
  const [advertise, setAdvertise] = useState<AdvertiseOut | null>(videoAd)

  const media = { mediaPath: MediaPath.Video, ...other }
  const isLocked = isMemberLocked(media)
  const handleTheater = () => setIsTheater(!isTheater)

  const handleAdEnd = () => {
    setAdvertise(null)
    setIsAutoplay(true)
    globalAdvertises.refetch()
  }

  const handleBreakEnd = (onEnd: () => void) => {
    onEnd()
    globalAdvertises.refetch()
  }

  const renderVideo = (content: React.ReactNode) => (
    <div className={cx(style.media_detail_video, isTheater && style.theater)}>
      <div className={style.contents}>{content}</div>
    </div>
  )

  const renderBreak = videoAd ? (onEnd: () => void) => <AdvertiseVideo item={videoAd} mediaUlid={other.ulid} onEnd={() => handleBreakEnd(onEnd)} /> : undefined

  return (
    <Main metaTitle={metaTitle(detail.title, detail.channel.name)} isDetail>
      <MediaDetail isPublished={isPublished} media={media}>
        <MediaDetailCommon
          media={media}
          list={list}
          series={series}
          isTheater={isTheater}
          main={
            <MediaDetailPin media={media} className={style.media_detail_main}>
              {renderVideo(
                isLocked ? (
                  <ExImage src={thumbnail} />
                ) : advertise !== null ? (
                  <AdvertiseVideo item={advertise} mediaUlid={other.ulid} onEnd={handleAdEnd} />
                ) : (
                  <Suspense fallback={<ExImage src={thumbnail} />}>
                    <VideoPlayer
                      src={video}
                      poster={thumbnail}
                      ulid={other.ulid}
                      scene={sceneUrl(video)}
                      autoPlay={isAutoplay}
                      isTheater={isTheater}
                      renderBreak={renderBreak}
                      onTheater={handleTheater}
                    />
                  </Suspense>
                ),
              )}
            </MediaDetailPin>
          }
        />
      </MediaDetail>
    </Main>
  )
}
