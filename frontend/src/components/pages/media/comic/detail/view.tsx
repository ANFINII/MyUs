import { useTranslation } from 'react-i18next'
import { queryKeys } from 'lib/query/keys'
import { ComicDetailsOut, ComicOut } from 'api/schema/media'
import { MediaPath } from 'utils/constants/enum'
import { metaTitle } from 'utils/functions/common'
import { isMemberLocked } from 'utils/functions/media/common'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import ImageViewer from 'components/widgets/ImageViewer'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import MediaSeriesConfirm from 'components/widgets/Media/Series/Confirm'
import Paywall from 'components/widgets/Paywall'

const scrollToTop = (element: HTMLDivElement | null) => element?.closest('main')?.scrollTo(0, 0)

interface Props {
  data: ComicDetailsOut
}

export default function ComicDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { thumbnail, pageCount, pages, isPurchased, isPublished, product, ...other } = detail

  const router = useRouter()
  const { t } = useTranslation()
  const { loading, handleLoading } = useLoading()

  const media = { mediaPath: MediaPath.Comic, ...other }
  const isLocked = !isMemberLocked(media) && !!product && pages.length < pageCount && !isPurchased
  const index = series.items.findIndex((item) => item.ulid === other.ulid)
  const prev = isMemberLocked(media) ? undefined : series.items[index - 1]
  const next = index === -1 || pages.length < pageCount ? undefined : series.items[index + 1]

  const handleRead = async (ulid: string) => {
    handleLoading(true)
    await router.push(`/media/comic/${ulid}`)
    handleLoading(false)
  }

  const renderConfirm = (item: ComicOut, isNext: boolean, onClose: () => void) => (
    <MediaSeriesConfirm
      seriesTitle={series.title}
      position={`${series.items.indexOf(item) + 1} / ${series.items.length}`}
      title={item.title}
      thumbnail={item.thumbnail}
      isNext={isNext}
      loading={loading}
      onClose={onClose}
      onRead={() => handleRead(item.ulid)}
    />
  )

  return (
    <Main metaTitle={metaTitle(detail.title, detail.channel.name)}>
      <MediaDetail isPublished={isPublished} media={media}>
        <ImageViewer
          ulid={other.ulid}
          pages={[thumbnail, ...pages]}
          isRtl
          renderPrev={prev && ((onClose) => renderConfirm(prev, false, onClose))}
          renderNext={next && ((onClose) => renderConfirm(next, true, onClose))}
        />
        <div key={other.ulid} ref={scrollToTop}>
          {isLocked && product && <Paywall kind="read" title={t('media.comic.paywallTitle')} channel={other.channel} product={product} queryKey={queryKeys.mediaComic(other.ulid)} />}
          <MediaDetailCommon media={media} list={list} series={series} />
        </div>
      </MediaDetail>
    </Main>
  )
}
