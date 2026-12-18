import { SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { getPictureUrl } from 'api/internal/media/common'
import { PictureDetailsOut } from 'api/schema/media'
import { FetchError, MediaPath } from 'utils/constants/enum'
import { metaTitle } from 'utils/functions/common'
import { downloadUrl } from 'utils/functions/file'
import { isMemberLocked } from 'utils/functions/media/common'
import { pictureImageLabel } from 'utils/functions/media/picture'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import ImageViewer from 'components/widgets/ImageViewer'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import MemberGate from 'components/widgets/MemberGate'
import Paywall from 'components/widgets/Paywall'
import style from './Detail.module.scss'

const DOWNLOAD_INTERVAL_MS = 500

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
  const isOwner = user.isActive && user.ulid === other.channel.owner.ulid
  const isDownload = !!product && (isOwner || isPurchased)
  const labels = ['', ...images.map((item) => (item.width > 0 ? pictureImageLabel(item) : ''))]
  const media = { mediaPath: MediaPath.Picture, ...other }
  const commercialLabel = isCommercial ? t('media.picture.commercialAllowed') : t('media.picture.commercialNotAllowed')
  const saleLabel = t('media.picture.saleLabel', { count: images.length, commercial: commercialLabel })
  const handleProtect = (e: SyntheticEvent) => e.preventDefault()

  const handleDownload = async () => {
    handleLoading(true)
    const ret = await getPictureUrl(other.ulid)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Get), true)
      return
    }
    ret.value.urls.forEach((url, i) => setTimeout(() => downloadUrl(url), i * DOWNLOAD_INTERVAL_MS))
  }

  return (
    <Main metaTitle={metaTitle(`/media/picture/${detail.ulid}`, { title: detail.title, owner: detail.channel.name })}>
      <MediaDetail isPublished={isPublished}>
        <MemberGate media={media}>
          <div className={style.viewer} onContextMenu={handleProtect} onDragStart={handleProtect}>
            <ImageViewer pages={pages} labels={labels} isFillScreen />
          </div>
          {isDownload && (
            <section className={style.original}>
              <p className={style.original_title}>{t('media.picture.originalTitle')}</p>
              <p className={style.original_label}>{saleLabel}</p>
              <Button color="green" size="s" name={t('action.download')} loading={loading} onClick={handleDownload} />
            </section>
          )}
          {product && !isOwner && !isPurchased && !isMemberLocked(media) && (
            <Paywall title={t('media.picture.originalTitle')} label={saleLabel} notice={t('media.picture.originalNotice')} product={product} />
          )}
          <MediaDetailCommon media={media} list={list} series={series} />
        </MemberGate>
      </MediaDetail>
    </Main>
  )
}
