import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { ImageItem } from 'types/internal/media/common'
import { postComic } from 'api/internal/media/create'
import { putComic } from 'api/internal/media/update'
import { ChannelOut } from 'api/schema/channel'
import { ComicCreateIn, ComicUpdateIn, ComicOut } from 'api/schema/media'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { PaymentSellerOut } from 'api/schema/payment'
import { Fetch, FetchError, ProductStatus, SaleStatus } from 'utils/constants/enum'
import { MEDIA_TITLE_MAX } from 'utils/functions/common'
import { datetimeHour, toDate } from 'utils/functions/datetime'
import { previewUrl } from 'utils/functions/file'
import { categoryName, IMAGE_ACCEPT } from 'utils/functions/media/common'
import { PICTURE_ACCEPT } from 'utils/functions/media/picture'
import { paidPagesError } from 'utils/functions/price'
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
import ComicModal from 'components/widgets/Modal/Comic'
import SaleOffModal from 'components/widgets/Modal/SaleOff'
import SaleInput from 'components/widgets/SaleInput'

const initData = (channels: ChannelOut[], data?: ComicOut): Omit<ComicCreateIn, 'pages'> => ({
  channelUlid: data?.channel.ulid ?? channels.find((c) => c.isDefault)!.ulid,
  categoryUlid: data?.category.ulid ?? '',
  title: data?.title ?? '',
  content: data?.content ?? '',
  price: data?.product?.price.amount ?? 0,
  freePages: data?.freePages ?? 0,
  isLimited: data?.isLimited ?? false,
  isPublished: data?.isPublished ?? true,
  publishedAt: data?.publishedAt ?? datetimeHour(),
})

const freeValues = { price: 0, freePages: 0 }

interface Props {
  channels: ChannelOut[]
  categories: CategoryOut[]
  seller: PaymentSellerOut
  data?: ComicOut
}

export default function ManageComicForm(props: Props): React.JSX.Element {
  const { channels, categories, seller, data } = props
  const initSaleStatus = data?.product?.status === ProductStatus.Stopped ? SaleStatus.Stopped : SaleStatus.OnSale

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [isPreviewModal, setIsPreviewModal] = useState<boolean>(false)
  const [isSaleModal, setIsSaleModal] = useState<boolean>(false)
  const [isSale, setIsSale] = useState<boolean>(!!data?.product)
  const [thumbnailSrc, setThumbnailSrc] = useState<string>(data?.thumbnail ?? '')
  const [saleStatus, setSaleStatus] = useState<SaleStatus>(initSaleStatus)
  const [pages, setPages] = useState<ImageItem[]>(data?.pages.map((page) => ({ key: page.path, src: page.url, thumbnail: page.thumbnail })) ?? [])
  const [values, setValues] = useState<Omit<ComicCreateIn, 'pages'>>(initData(channels, data))

  const isEdit = !!data
  const isPublishedAtEdit = !data || toDate(data.publishedAt) > toDate()
  const currency = data?.product?.price.currency ?? seller.currency
  const submitName = isEdit ? t('action.save') : t('action.create')
  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const categoryOptions = [{ label: t('manage.form.unselected'), value: '' }, ...categories.map((c) => ({ label: categoryName(c, i18n.language), value: c.ulid }))]

  const handleBack = () => router.push('/manage/comic')
  const handlePreviewModal = () => setIsPreviewModal(!isPreviewModal)
  const handleSaleModal = () => setIsSaleModal(!isSaleModal)
  const handleSale = () => setIsSale(!isSale)
  const handleLimited = () => setValues({ ...values, isLimited: !values.isLimited })
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handlePublishedAt = (publishedAt: Date) => setValues({ ...values, publishedAt })
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handlePrice = (price: number) => setValues({ ...values, price })
  const handleStop = () => setSaleStatus(saleStatus === SaleStatus.Stopped ? SaleStatus.OnSale : SaleStatus.Stopped)
  const handleFreePages = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, freePages: Number(e.target.value) })

  const handleFile = (file: File) => {
    if (values.thumbnail) URL.revokeObjectURL(thumbnailSrc)
    setThumbnailSrc(previewUrl(file))
    setValues({ ...values, thumbnail: file })
  }

  const handleCreate = async (request: ComicCreateIn) => {
    const ret = await postComic(request)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    handleToast(Fetch.Save, false)
    router.push(`/manage/comic/${ret.value.ulid}`)
  }

  const handleUpdate = async (ulid: string, request: ComicUpdateIn) => {
    const ret = await putComic(ulid, request)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageComic(ulid) })
    handleToast(Fetch.Save, false)
    if (isSale) return
    setSaleStatus(SaleStatus.OnSale)
    setValues((prev) => ({ ...prev, ...freeValues }))
  }

  const handleSave = async () => {
    const { channelUlid, ...request } = isSale ? values : { ...values, ...freeValues }
    const files = pages.flatMap((page) => (page.file ? [page.file] : []))
    handleLoading(true)
    if (data) {
      await handleUpdate(data.ulid, { ...request, saleStatus: isSale ? saleStatus : SaleStatus.Free, pages: pages.map((page) => (page.file ? '' : page.key)), newPages: files })
    } else {
      await handleCreate({ ...request, channelUlid, pages: files })
    }
    handleLoading(false)
    setIsSaleModal(false)
  }

  const handleForm = async () => {
    const { channelUlid, ...request } = values
    const { categoryUlid, title, content, thumbnail } = request
    if (!validate({ channelUlid, categoryUlid, title, content, pages, ...(!isEdit && { thumbnail }) })) return
    const paidError = isSale ? paidPagesError(values.price, pages.length, values.freePages) : ''
    if (paidError !== '') {
      handleToast(paidError, true)
      return
    }
    if (!isSale && (values.price !== 0 || values.freePages !== 0)) {
      handleSaleModal()
      return
    }
    await handleSave()
  }

  const button = (
    <HStack gap="4">
      <Button name={t('manage.button.preview')} color="purple" size="s" onClick={handlePreviewModal} />
      <Button name={submitName} color="green" size="s" loading={loading} onClick={handleForm} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Comic" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          <ToggleField label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <LimitedToggle channelUlid={values.channelUlid} isActive={values.isLimited} onClick={handleLimited} />
          <DateSelect label={t('manage.form.publishedAt')} value={values.publishedAt} mode="future" disabled={!isPublishedAtEdit} isTime onChange={handlePublishedAt} />
          <Select label={t('manage.form.channel')} value={values.channelUlid} name="channelUlid" options={channelOptions} full disabled={isEdit} onChange={handleSelect} />
          <Select label={t('manage.form.category')} value={values.categoryUlid} name="categoryUlid" error={error} options={categoryOptions} full required onChange={handleSelect} />
          <Input label={t('manage.form.title')} value={values.title} name="title" error={error} maxLength={MEDIA_TITLE_MAX} required onChange={handleInput} />
          <Textarea label={t('manage.form.content')} value={values.content} name="content" error={error} maxHeight="m" required onChange={handleText} />
          <InputFile label={t('manage.form.thumbnail')} accept={IMAGE_ACCEPT} error={error} required={!isEdit} onChange={handleFile} />
          <ImageListEditor label={t('manage.form.pages')} addLabel={t('manage.form.pageAdd')} hint={t('manage.form.pageHint')} thumbnail={thumbnailSrc} accept={PICTURE_ACCEPT} items={pages} error={error} required onChange={setPages} />
          <SaleInput
            isSale={isSale}
            isStopped={saleStatus === SaleStatus.Stopped}
            price={values.price}
            currency={currency}
            isAvailable={seller.isAvailable || !!data?.product}
            isEnabled={seller.isEnabled || !!data?.product}
            onSale={handleSale}
            onPrice={handlePrice}
            onStop={data?.product ? handleStop : undefined}
          >
            <Input label={t('manage.form.freePages')} value={String(values.freePages)} type="number" name="freePages" onChange={handleFreePages} />
          </SaleInput>
        </VStack>
      </form>
      <SaleOffModal open={isSaleModal} isEdit={isEdit} loading={loading} onClose={handleSaleModal} onAction={handleSave} />
      <ComicModal open={isPreviewModal} onClose={handlePreviewModal} pages={[thumbnailSrc, ...pages.map((page) => page.src)].filter((src) => src !== '')} />
    </Main>
  )
}
