import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { ImageItem } from 'types/internal/media/common'
import { postPicture } from 'api/internal/media/create'
import { ChannelOut } from 'api/schema/channel'
import { PictureCreateIn } from 'api/schema/media'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { PaymentSellerOut } from 'api/schema/payment'
import { FetchError } from 'utils/constants/enum'
import { MEDIA_TITLE_MAX } from 'utils/functions/common'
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
import Input from 'components/parts/Input'
import DateSelect from 'components/parts/Input/DateSelect'
import InputFile from 'components/parts/Input/File'
import Select from 'components/parts/Input/Select'
import Textarea from 'components/parts/Input/Textarea'
import ToggleField from 'components/parts/Input/ToggleField'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import ImageListEditor from 'components/widgets/ImageListEditor'
import LimitedToggle from 'components/widgets/LimitedToggle'
import SaleInput from 'components/widgets/SaleInput'

interface Props {
  channels: ChannelOut[]
  categories: CategoryOut[]
  seller: PaymentSellerOut
}

export default function ManagePictureCreate(props: Props): React.JSX.Element {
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

  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const categoryOptions = [{ label: t('manage.form.unselected'), value: '' }, ...categories.map((c) => ({ label: c.jpName, value: c.ulid }))]

  const handleBack = () => router.push('/manage/picture')
  const handleLimited = () => setValues({ ...values, isLimited: !values.isLimited })
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handlePublishedAt = (publishedAt: Date) => setValues({ ...values, publishedAt })
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })

  const handleFile = (file: File) => {
    if (thumbnailSrc) URL.revokeObjectURL(thumbnailSrc)
    setThumbnailSrc(previewUrl(file))
    setValues({ ...values, thumbnail: file })
  }

  const handlePrice = (price: number) => setValues({ ...values, price })
  const handleCommercial = () => setValues({ ...values, isCommercial: !values.isCommercial })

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
      <Button color="green" size="s" name={t('action.create')} loading={loading} onClick={handleForm} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Picture" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="">
        <VStack gap="8">
          <ToggleField label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <LimitedToggle channelUlid={values.channelUlid} isActive={values.isLimited} onClick={handleLimited} />
          <DateSelect label={t('manage.form.publishedAt')} value={values.publishedAt} mode="future" isTime onChange={handlePublishedAt} />
          <Select label={t('manage.form.channel')} name="channelUlid" value={values.channelUlid} options={channelOptions} full onChange={handleSelect} />
          <Select label={t('manage.form.category')} name="categoryUlid" value={values.categoryUlid} options={categoryOptions} full required error={error} onChange={handleSelect} />
          <Input label={t('manage.form.title')} name="title" maxLength={MEDIA_TITLE_MAX} required error={error} onChange={handleInput} />
          <Textarea label={t('manage.form.content')} name="content" maxHeight="m" required error={error} onChange={handleText} />
          <InputFile label={t('manage.form.thumbnail')} accept="image/*" required error={error} onChange={handleFile} />
          <ImageListEditor label={t('manage.form.image')} addLabel={t('manage.form.imageAdd')} hint={t('manage.form.imageHint')} thumbnail={thumbnailSrc} items={images} max={PICTURE_IMAGE_MAX} required error={error} onChange={setImages} />
          <SaleInput isSale={isSale} price={values.price} currency={seller.currency} isAvailable={seller.isAvailable} isEnabled={seller.isEnabled} onSale={handleSale} onPrice={handlePrice}>
            <ToggleField label={t('manage.form.commercial')} isActive={values.isCommercial} onClick={handleCommercial} />
          </SaleInput>
        </VStack>
      </form>
    </Main>
  )
}
