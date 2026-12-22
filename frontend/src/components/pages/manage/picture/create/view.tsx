import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { ImageItem } from 'types/internal/media/common'
import { postPicture } from 'api/internal/media/create'
import { ChannelOut } from 'api/schema/channel'
import { PictureCreateIn } from 'api/schema/media'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { PaymentSellerOut } from 'api/schema/payment'
import { FetchError } from 'utils/constants/enum'
import { datetimeHour } from 'utils/functions/datetime'
import { previewUrl } from 'utils/functions/file'
import { PICTURE_IMAGE_MAX } from 'utils/functions/media/picture'
import { picturePriceError } from 'utils/functions/price'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import InputFile from 'components/parts/Input/File'
import ToggleField from 'components/parts/Input/ToggleField'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import ImageListEditor from 'components/widgets/ImageListEditor'
import SaleInput from 'components/widgets/SaleInput'
import ManageMediaForm, { MediaFormValues } from '../../_container/MediaForm'

interface Props {
  channels: ChannelOut[]
  categories: CategoryOut[]
  seller: PaymentSellerOut
}

export default function PictureCreate(props: Props): React.JSX.Element {
  const { channels, categories, seller } = props

  const channelUlid = channels.find((c) => c.isDefault)!.ulid

  const router = useRouter()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [isSale, setIsSale] = useState<boolean>(false)
  const [thumbnailSrc, setThumbnailSrc] = useState<string>('')
  const [images, setImages] = useState<ImageItem[]>([])
  const [values, setValues] = useState<PictureCreateIn>({ channelUlid, categoryUlid: '', title: '', content: '', price: 0, isCommercial: false, isLimited: false, isPublished: true, publishedAt: datetimeHour() })

  const handleBack = () => router.push('/manage/picture')
  const handleChannel = (channelUlid: string) => setValues({ ...values, channelUlid })
  const handleFields = (fields: Partial<MediaFormValues>) => setValues({ ...values, ...fields })
  const handlePrice = (price: number) => setValues({ ...values, price })
  const handleCommercial = () => setValues({ ...values, isCommercial: !values.isCommercial })

  const handleFile = (file: File) => {
    if (thumbnailSrc) URL.revokeObjectURL(thumbnailSrc)
    setThumbnailSrc(previewUrl(file))
    setValues({ ...values, thumbnail: file })
  }

  const handleSale = () => {
    if (isSale) setValues({ ...values, price: 0, isCommercial: false })
    setIsSale(!isSale)
  }

  const handleForm = async () => {
    const { channelUlid, categoryUlid, title, content, thumbnail } = values
    const files = images.flatMap((image) => (image.file ? [image.file] : []))
    if (!validate({ channelUlid, categoryUlid, title, content, thumbnail, images: files })) return
    const priceError = isSale ? picturePriceError(values.price) : ''
    if (priceError !== '') {
      handleToast(priceError, true)
      return
    }
    handleLoading(true)
    const ret = await postPicture({ ...values, images: files })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push({ pathname: '/manage/picture', query: { channel: channelUlid } })
  }

  const button = (
    <HStack gap="4">
      <Button name={t('action.create')} color="green" size="s" loading={loading} onClick={handleForm} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Picture" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="">
        <VStack gap="8">
          <ManageMediaForm channels={channels} categories={categories} channelUlid={values.channelUlid} values={values} error={error} onChannel={handleChannel} onChange={handleFields} />
          <InputFile label={t('manage.form.thumbnail')} accept="image/*" error={error} required onChange={handleFile} />
          <ImageListEditor label={t('manage.form.image')} addLabel={t('manage.form.imageAdd')} hint={t('manage.form.imageHint')} thumbnail={thumbnailSrc} items={images} max={PICTURE_IMAGE_MAX} error={error} required onChange={setImages} />
          <SaleInput isSale={isSale} price={values.price} currency={seller.currency} isAvailable={seller.isAvailable} isEnabled={seller.isEnabled} onSale={handleSale} onPrice={handlePrice}>
            <ToggleField label={t('manage.form.commercial')} isActive={values.isCommercial} onClick={handleCommercial} />
          </SaleInput>
        </VStack>
      </form>
    </Main>
  )
}
