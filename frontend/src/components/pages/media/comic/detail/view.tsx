import { useTranslation } from 'react-i18next'
import { queryKeys } from 'lib/query/keys'
import { ComicDetailsOut } from 'api/schema/media'
import { MediaPath } from 'utils/constants/enum'
import { metaTitle } from 'utils/functions/common'
import { isMemberLocked } from 'utils/functions/media/common'
import Main from 'components/layout/Main'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import MediaDetailPin from 'components/widgets/Media/Detail/Pin'
import MediaSeriesViewer from 'components/widgets/Media/Series/Viewer'
import Paywall from 'components/widgets/Paywall'

interface Props {
  data: ComicDetailsOut
}

export default function ComicDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { thumbnail, pageCount, pages, pageThumbnails, isPurchased, isPublished, product, ...other } = detail

  const { t } = useTranslation()

  const media = { mediaPath: MediaPath.Comic, ...other }
  const isLocked = !isMemberLocked(media) && !!product && pages.length < pageCount && !isPurchased

  return (
    <Main metaTitle={metaTitle(detail.title, detail.channel.name)}>
      <MediaDetail isPublished={isPublished} media={media}>
        <MediaDetailPin media={media}>
          <MediaSeriesViewer
            series={series}
            mediaPath={MediaPath.Comic}
            ulid={other.ulid}
            pages={[thumbnail, ...pages]}
            thumbnails={[thumbnail, ...pageThumbnails]}
            isLocked={isMemberLocked(media)}
            isRest={pages.length < pageCount}
            isRtl
          />
        </MediaDetailPin>
        {isLocked && product && <Paywall kind="read" heading={t('media.comic.rest')} title={other.title} thumbnail={thumbnail} labels={[t('media.comic.pageRest', { count: pageCount - pages.length })]} channel={other.channel} product={product} queryKey={queryKeys.mediaComic(other.ulid)} />}
        <MediaDetailCommon media={media} list={list} series={series} />
      </MediaDetail>
    </Main>
  )
}
