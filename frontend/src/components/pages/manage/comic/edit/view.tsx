import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { ImageItem } from 'types/internal/media/common'
import { putComic } from 'api/internal/media/update'
import { ChannelOut } from 'api/schema/channel'
import { ComicUpdateIn } from 'api/schema/media'
import { ComicOut } from 'api/schema/media'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { PaymentSellerOut } from 'api/schema/payment'
import { Fetch, FetchError, ProductStatus, SaleStatus } from 'utils/constants/enum'
import { MEDIA_TITLE_MAX } from 'utils/functions/common'
import { toDate } from 'utils/functions/datetime'
import { previewUrl } from 'utils/functions/file'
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
import SaleInput from 'components/widgets/SaleInput'

interface Props {
  channels: ChannelOut[]
  categories: CategoryOut[]
  seller: PaymentSellerOut
  data: ComicOut
}

export default function ManageComicEdit(props: Props): React.JSX.Element {
  const { channels, categories, seller, data } = props
  const { title, content, freePages, isLimited, isPublished, publishedAt, category } = data
  const price = data.product?.price.amount ?? 0
  const currency = data.product?.price.currency ?? seller.currency
  const saleStatus = data.product?.status === ProductStatus.Stopped ? SaleStatus.Stopped : SaleStatus.OnSale
  const categoryUlid = category.ulid

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isSale, setIsSale] = useState<boolean>(!!data.product)
  const [previewCover, setPreviewCover] = useState<string>('')
  const [cover, setCover] = useState<string>(data.thumbnail)
  const [pages, setPages] = useState<ImageItem[]>(data.pages.map((page) => ({ key: page.path, src: page.url })))
  const [values, setValues] = useState<Omit<ComicUpdateIn, 'pages'>>({ title, content, price, saleStatus, isLimited, isPublished, publishedAt, freePages, categoryUlid })

  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const categoryOptions = [{ label: t('manage.form.unselected'), value: '' }, ...categories.map((c) => ({ label: c.jpName, value: c.ulid }))]
  const isPublishedAtEdit = toDate(publishedAt) > toDate()

  const handleBack = () => router.push('/manage/comic')
  const handleLimited = () => setValues({ ...values, isLimited: !values.isLimited })
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handlePublishedAt = (publishedAt: Date) => setValues({ ...values, publishedAt })
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })

  const handleFile = (file: File) => {
    if (values.thumbnail) URL.revokeObjectURL(cover)
    setCover(previewUrl(file))
    setValues({ ...values, thumbnail: file })
  }

  const handlePrice = (price: number) => setValues({ ...values, price })
  const handleStop = () => setValues({ ...values, saleStatus: values.saleStatus === SaleStatus.Stopped ? SaleStatus.OnSale : SaleStatus.Stopped })
  const handleFreePages = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, freePages: Number(e.target.value) })

  const handleModal = () => {
    if (isModal) {
      if (values.thumbnail) URL.revokeObjectURL(previewCover)
      setPreviewCover('')
    } else {
      setPreviewCover(values.thumbnail ? previewUrl(values.thumbnail) : data.thumbnail)
    }
    setIsModal(!isModal)
  }

  const handleSale = () => {
    const sale = isSale ? { saleStatus: SaleStatus.Free, price: 0, freePages: 0 } : { saleStatus: SaleStatus.OnSale }
    setValues({ ...values, ...sale })
    setIsSale(!isSale)
  }

  const handleForm = async () => {
    const { categoryUlid, title, content } = values
    if (!validate({ categoryUlid, title, content, pages })) return
    const paidError = isSale ? paidPagesError(values.price, pages.length, values.freePages) : ''
    if (paidError !== '') {
      handleToast(paidError, true)
      return
    }
    const newPages = pages.flatMap((page) => (page.file ? [page.file] : []))
    const request = { ...values, pages: pages.map((page) => (page.file ? '' : page.key)), newPages }
    handleLoading(true)
    const ret = await putComic(data.ulid, request)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageComic(data.ulid) })
    handleToast(Fetch.Save, false)
  }

  const button = (
    <HStack gap="4">
      <Button color="purple" size="s" name={t('manage.button.preview')} onClick={handleModal} />
      <Button color="green" size="s" name={t('action.save')} loading={loading} onClick={handleForm} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Comic" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          <ToggleField label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <LimitedToggle channelUlid={data.channel.ulid} isActive={values.isLimited} onClick={handleLimited} />
          <DateSelect label={t('manage.form.publishedAt')} value={values.publishedAt} mode="future" disabled={!isPublishedAtEdit} isTime onChange={handlePublishedAt} />
          <Select label={t('manage.form.channel')} name="channelUlid" value={data.channel.ulid} options={channelOptions} full disabled />
          <Select label={t('manage.form.category')} name="categoryUlid" value={values.categoryUlid} options={categoryOptions} full required error={error} onChange={handleSelect} />
          <Input label={t('manage.form.title')} name="title" maxLength={MEDIA_TITLE_MAX} value={values.title} required error={error} onChange={handleInput} />
          <Textarea label={t('manage.form.content')} name="content" maxHeight="m" value={values.content} required error={error} onChange={handleText} />
          <InputFile label={t('manage.form.thumbnail')} accept="image/*" required error={error} onChange={handleFile} />
          <ImageListEditor label={t('manage.form.pages')} addLabel={t('manage.form.pageAdd')} hint={t('manage.form.pageHint')} cover={cover} items={pages} required error={error} onChange={setPages} />
          <SaleInput
            isSale={isSale}
            isStopped={values.saleStatus === SaleStatus.Stopped}
            price={values.price}
            currency={currency}
            isAvailable={seller.isAvailable || !!data.product}
            isEnabled={seller.isEnabled || !!data.product}
            onSale={handleSale}
            onPrice={handlePrice}
            onStop={data.product ? handleStop : undefined}
          >
            <Input label={t('manage.form.freePages')} type="number" name="freePages" value={String(values.freePages)} onChange={handleFreePages} />
          </SaleInput>
        </VStack>
      </form>
      <ComicModal open={isModal} onClose={handleModal} pages={[previewCover, ...pages.map((page) => page.src)]} />
    </Main>
  )
}
