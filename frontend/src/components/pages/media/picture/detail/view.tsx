import { SyntheticEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { PictureDetailOut } from 'types/internal/media/output'
import { getPictureUrl } from 'api/internal/media/download'
import { FetchError, MediaPath } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { downloadUrl } from 'utils/functions/file'
import { pictureImageLabel } from 'utils/functions/media/picture'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Divide from 'components/parts/Divide'
import ExImage from 'components/parts/ExImage'
import LightBox from 'components/widgets/LightBox'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import Paywall from 'components/widgets/Paywall'
import style from './Detail.module.scss'

const DOWNLOAD_INTERVAL_MS = 500

interface Props {
  data: PictureDetailOut
}

export default function PictureDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { image, isCommercial, isPurchased, images, product, publish, ...other } = detail

  const { t } = useTranslation()
  const { user } = useUser()
  const { toast, handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [index, setIndex] = useState<number>(0)

  const current = images[index]
  const isOwner = user.isActive && user.ulid === other.channel.ownerUlid
  const commercialLabel = isCommercial ? t('media.picture.commercialAllowed') : t('media.picture.commercialNotAllowed')
  const saleLabel = t('media.picture.saleLabel', { count: images.length, commercial: commercialLabel })

  const handleProtect = (e: SyntheticEvent) => e.preventDefault()
  const handleImage = (i: number) => () => setIndex(i)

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
    <Main metaTitle="Picture" toast={toast}>
      <MediaDetail publish={publish}>
        <div className={style.viewer} onContextMenu={handleProtect} onDragStart={handleProtect}>
          <div className={style.media_detail}>
            <div className={style.contents}>
              <LightBox src={current?.image ?? image} title={other.title} />
            </div>
          </div>
          {images.length > 1 && (
            <ul className={style.thumbnails}>
              {images.map((item, i) => (
                <li key={item.image}>
                  <button type="button" className={cx(style.thumbnail, i === index && style.active)} onClick={handleImage(i)}>
                    <ExImage src={item.image} className={style.thumbnail_image} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {current !== undefined && current.width > 0 && (
          <p className={style.image_label}>
            <span>{`${index + 1} / ${images.length}`}</span>
            <span>{pictureImageLabel(current)}</span>
          </p>
        )}
        {product !== null && (isOwner || isPurchased) && (
          <section className={style.original}>
            <p className={style.original_title}>{t('media.picture.originalTitle')}</p>
            <p className={style.original_label}>{saleLabel}</p>
            <Button color="green" size="s" name={t('media.picture.originalDownload')} loading={loading} onClick={handleDownload} />
          </section>
        )}
        {product !== null && !isOwner && !isPurchased && (
          <Paywall title={t('media.picture.originalTitle')} label={saleLabel} notice={t('media.picture.originalNotice')} product={product} handleToast={handleToast} />
        )}
        <Divide />
        <MediaDetailCommon media={{ mediaPath: MediaPath.Picture, ...other }} list={list} series={series} handleToast={handleToast} />
      </MediaDetail>
    </Main>
  )
}
