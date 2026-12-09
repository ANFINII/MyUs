import { useTranslation } from 'react-i18next'
import { ComicDetailsOut } from 'api/schema/media'
import { MediaPath } from 'utils/constants/enum'
import Main from 'components/layout/Main'
import ImageViewer from 'components/widgets/ImageViewer'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import Paywall from 'components/widgets/Paywall'
import PaywallMembership from 'components/widgets/Paywall/Membership'

interface Props {
  data: ComicDetailsOut
}

export default function ComicDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { thumbnail, pageCount, pages, isPurchased, isPublished, product, ...other } = detail

  const { t } = useTranslation()

  const isMemberLocked = other.isLimited && !other.mediaUser.isMember
  const isLocked = !isMemberLocked && !!product && pages.length < pageCount && !isPurchased

  return (
    <Main metaTitle="Comic">
      <MediaDetail isPublished={isPublished}>
        <ImageViewer pages={[thumbnail, ...pages]} isRtl />
        {isMemberLocked && <PaywallMembership channelUlid={other.channel.ulid} />}
        {isLocked && product && <Paywall title={t('media.comic.paywallTitle')} notice={t('media.comic.paywallNotice')} product={product} />}
        <MediaDetailCommon media={{ mediaPath: MediaPath.Comic, ...other }} list={list} series={series} />
      </MediaDetail>
    </Main>
  )
}
