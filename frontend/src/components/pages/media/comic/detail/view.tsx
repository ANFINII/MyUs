import { Fragment, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { queryKeys } from 'lib/query/keys'
import { ComicDetailsOut } from 'api/schema/media'
import { MediaPath } from 'utils/constants/enum'
import { metaTitle } from 'utils/functions/common'
import { isMemberLocked } from 'utils/functions/media/common'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import ImageViewer from 'components/widgets/ImageViewer'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import MediaSeriesNext from 'components/widgets/Media/Series/Next'
import Paywall from 'components/widgets/Paywall'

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
  const next = index === -1 || pages.length < pageCount ? undefined : series.items[index + 1]

  const handleNext = async () => {
    if (!next) return
    handleLoading(true)
    await router.push(`/media/comic/${next.ulid}`)
    handleLoading(false)
  }

  useEffect(() => {
    document.querySelector('main')?.scrollTo(0, 0)
  }, [other.ulid])

  const renderEnd = (onClose: () => void) =>
    next && (
      <MediaSeriesNext
        seriesTitle={series.title}
        position={`${index + 2} / ${series.items.length}`}
        title={next.title}
        thumbnail={next.thumbnail}
        loading={loading}
        onClose={onClose}
        onNext={handleNext}
      />
    )

  return (
    <Main metaTitle={metaTitle(detail.title, detail.channel.name)}>
      <MediaDetail isPublished={isPublished} media={media}>
        <ImageViewer ulid={other.ulid} pages={[thumbnail, ...pages]} isRtl renderEnd={next && renderEnd} />
        <Fragment key={other.ulid}>
          {isLocked && product && <Paywall kind="read" title={t('media.comic.paywallTitle')} channel={other.channel} product={product} queryKey={queryKeys.mediaComic(other.ulid)} />}
          <MediaDetailCommon media={media} list={list} series={series} />
        </Fragment>
      </MediaDetail>
    </Main>
  )
}
