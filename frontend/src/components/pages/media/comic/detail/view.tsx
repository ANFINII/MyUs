import { useTranslation } from 'react-i18next'
import { ComicDetails } from 'types/internal/media/output'
import { MediaPath } from 'utils/constants/enum'
import Main from 'components/layout/Main'
import ImageViewer from 'components/widgets/ImageViewer'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import Paywall from 'components/widgets/Paywall'

interface Props {
  data: ComicDetails
}

export default function ComicDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { image, pageCount, isPurchased, pages, product, isPublished, ...other } = detail

  const { t } = useTranslation()

  const isLocked = !!product && pages.length < pageCount && !isPurchased

  return (
    <Main metaTitle="Comic">
      <MediaDetail isPublished={isPublished}>
        <ImageViewer pages={[image, ...pages]} />
        {isLocked && product && <Paywall title={t('media.comic.paywallTitle')} notice={t('media.comic.paywallNotice')} product={product} />}
        <MediaDetailCommon media={{ mediaPath: MediaPath.Comic, ...other }} list={list} series={series} />
      </MediaDetail>
    </Main>
  )
}
