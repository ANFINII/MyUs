import { SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { getPictureDownloadUrl } from 'api/internal/media/common'
import { PictureDetailsOut } from 'api/schema/media'
import { FetchError, MediaPath } from 'utils/constants/enum'
import { metaTitle } from 'utils/functions/common'
import { downloadUrls } from 'utils/functions/file'
import { isMemberLocked } from 'utils/functions/media/common'
import { pictureImageLabel } from 'utils/functions/media/picture'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import MediaDetailPin from 'components/widgets/Media/Detail/Pin'
import MediaSeriesViewer from 'components/widgets/Media/Series/Viewer'
import Paywall from 'components/widgets/Paywall'
import PurchaseBar from 'components/widgets/PurchaseBar'
import style from './Detail.module.scss'

interface Props {
  data: PictureDetailsOut
}

export default function PictureDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { thumbnail, isCommercial, isPurchased, isPublished, images, product, ...other } = detail

  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()

  const pages = [thumbnail, ...images.map((item) => item.url)]
  const thumbnails = [thumbnail, ...images.map((item) => item.thumbnail)]
  const isOwner = user.isActive && user.ulid === other.channel.owner.ulid
  const isDownload = !!product && (isOwner || isPurchased)
  const labels = ['', ...images.map((item) => (item.width > 0 ? pictureImageLabel(item) : ''))]
  const media = { mediaPath: MediaPath.Picture, ...other }
  const commercialLabel = isCommercial ? t('media.picture.commercialAllowed') : t('media.picture.commercialNotAllowed')
  const saleLabel = t('media.picture.saleLabel', { count: images.length, commercial: commercialLabel })
  const handleProtect = (e: SyntheticEvent) => e.preventDefault()

  const handleDownload = async () => {
    handleLoading(true)
    const ret = await getPictureDownloadUrl(other.ulid)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Get), true)
      return
    }
    downloadUrls(ret.value.urls)
  }

  return (
    <Main metaTitle={metaTitle(detail.title, detail.channel.name)}>
      <MediaDetail isPublished={isPublished} media={media}>
        <MediaDetailPin media={media}>
          <div className={style.viewer} onContextMenu={handleProtect} onDragStart={handleProtect}>
            <MediaSeriesViewer series={series} mediaPath={MediaPath.Picture} ulid={other.ulid} pages={pages} thumbnails={thumbnails} labels={labels} isLocked={isMemberLocked(media)} isFillScreen />
          </div>
        </MediaDetailPin>
        {isDownload && (
          <PurchaseBar title={t('media.picture.originalTitle')} labels={[saleLabel]}>
            <Button name={t('action.download')} color="green" size="s" loading={loading} onClick={handleDownload} />
          </PurchaseBar>
        )}
        {product && !isOwner && !isPurchased && !isMemberLocked(media) && (
          <Paywall
            kind="download"
            heading={t('media.picture.originalTitle')}
            title={other.title}
            labels={[saleLabel]}
            modalLabels={[t('media.picture.originalLabel', { label: saleLabel })]}
            channel={other.channel}
            product={product}
            queryKey={queryKeys.mediaPicture(other.ulid)}
          />
        )}
        <MediaDetailCommon media={media} list={list} series={series} />
      </MediaDetail>
    </Main>
  )
}
