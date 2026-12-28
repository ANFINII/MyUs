import { ComicOut, PictureOut } from 'api/schema/media'
import { MediaSeriesOut } from 'api/schema/media/common'
import { MediaPath } from 'utils/constants/enum'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import ImageViewer from 'components/widgets/ImageViewer'
import MediaSeriesConfirm from 'components/widgets/Media/Series/Confirm'

interface Props {
  series: MediaSeriesOut<ComicOut | PictureOut>
  mediaPath: MediaPath.Comic | MediaPath.Picture
  ulid: string
  pages: string[]
  thumbnails: string[]
  labels?: string[]
  isLocked: boolean
  isRest?: boolean
  isFillScreen?: boolean
  isRtl?: boolean
}

export default function MediaSeriesViewer(props: Props): React.JSX.Element {
  const { series, mediaPath, ulid, pages, thumbnails, labels, isLocked, isRest = false, isFillScreen, isRtl } = props
  const { title, items } = series

  const router = useRouter()
  const { loading, handleLoading } = useLoading()

  const index = items.findIndex((item) => item.ulid === ulid)
  const isSeries = index !== -1 && !isLocked
  const prev = isSeries ? items[index - 1] : undefined
  const next = isSeries && !isRest ? items[index + 1] : undefined

  const handleMove = async (ulid: string) => {
    handleLoading(true)
    const move = router.isOverlayEntry() ? router.replace : router.push
    await move(`/media/${mediaPath}/${ulid}`)
    handleLoading(false)
  }

  const renderConfirm = (item: ComicOut | PictureOut, isNext: boolean, onClose: () => void) => (
    <MediaSeriesConfirm
      mediaPath={mediaPath}
      seriesTitle={title}
      position={`${items.indexOf(item) + 1} / ${items.length}`}
      title={item.title}
      thumbnail={item.thumbnail}
      isNext={isNext}
      loading={loading}
      onClose={onClose}
      onMove={() => handleMove(item.ulid)}
    />
  )

  return (
    <ImageViewer
      pages={pages}
      thumbnails={thumbnails}
      labels={labels}
      isFillScreen={isFillScreen}
      isRtl={isRtl}
      isPinned={!isLocked}
      isTall={mediaPath === MediaPath.Comic}
      renderPrev={prev && ((onClose) => renderConfirm(prev, false, onClose))}
      renderNext={next && ((onClose) => renderConfirm(next, true, onClose))}
    />
  )
}
