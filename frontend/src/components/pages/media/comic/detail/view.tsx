import { useTranslation } from 'react-i18next'
import { ComicDetailsOut } from 'api/schema/media'
import { MediaPath } from 'utils/constants/enum'
import { metaTitle } from 'utils/functions/common'
import { isMemberLocked } from 'utils/functions/media/common'
import Main from 'components/layout/Main'
import ImageViewer from 'components/widgets/ImageViewer'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import MemberGate from 'components/widgets/MemberGate'
import Paywall from 'components/widgets/Paywall'

interface Props {
  data: ComicDetailsOut
}

export default function ComicDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { thumbnail, pageCount, pages, isPurchased, isPublished, product, ...other } = detail

  const { t } = useTranslation()

  const media = { mediaPath: MediaPath.Comic, ...other }
  const isLocked = !isMemberLocked(media) && !!product && pages.length < pageCount && !isPurchased

  return (
    <Main metaTitle={metaTitle(`/media/comic/${detail.ulid}`, { title: detail.title, owner: detail.channel.name })}>
      <MediaDetail isPublished={isPublished}>
        <MemberGate media={media}>
          <ImageViewer pages={[thumbnail, ...pages]} isRtl />
          {isLocked && product && <Paywall title={t('media.comic.paywallTitle')} notice={t('media.comic.paywallNotice')} product={product} />}
          <MediaDetailCommon media={media} list={list} series={series} />
        </MemberGate>
      </MediaDetail>
    </Main>
  )
}
