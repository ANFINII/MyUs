import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { postBlog } from 'api/internal/media/create'
import { putBlog } from 'api/internal/media/update'
import { ChannelOut } from 'api/schema/channel'
import { BlogCreateIn, BlogUpdateIn, BlogOut } from 'api/schema/media'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { PaymentSellerOut } from 'api/schema/payment'
import { Fetch, FetchError, ProductStatus, SaleStatus } from 'utils/constants/enum'
import { MEDIA_TITLE_MAX } from 'utils/functions/common'
import { datetimeHour, toDate } from 'utils/functions/datetime'
import { normalizeRichtext } from 'utils/functions/media/blog'
import { IMAGE_ACCEPT } from 'utils/functions/media/common'
import { paidTextError } from 'utils/functions/price'
import { useAi } from 'components/hooks/useAi'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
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
import LimitedToggle from 'components/widgets/LimitedToggle'
import BlogModal from 'components/widgets/Modal/Blog'
import SaleOffModal from 'components/widgets/Modal/SaleOff'
import SaleInput from 'components/widgets/SaleInput'
import TextEditor from 'components/widgets/TextEditor'
import AiTitle from '../AiTitle'

const initData = (channels: ChannelOut[], data?: BlogOut): BlogCreateIn => ({
  channelUlid: data?.channel.ulid ?? channels.find((c) => c.isDefault)!.ulid,
  categoryUlid: data?.category.ulid ?? '',
  title: data?.title ?? '',
  content: data?.content ?? '',
  richtext: data?.richtext ?? '',
  paidText: data?.paidText ?? '',
  price: data?.product?.price.amount ?? 0,
  isPromotion: data?.isPromotion ?? false,
  isLimited: data?.isLimited ?? false,
  isPublished: data?.isPublished ?? true,
  publishedAt: data?.publishedAt ?? datetimeHour(),
})

const freeValues = { paidText: '', price: 0 }

interface Props {
  channels: ChannelOut[]
  categories: CategoryOut[]
  seller: PaymentSellerOut
  data?: BlogOut
}

export default function ManageBlogForm(props: Props): React.JSX.Element {
  const { channels, categories, seller, data } = props
  const initSaleStatus = data?.product?.status === ProductStatus.Stopped ? SaleStatus.Stopped : SaleStatus.OnSale

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const { handleToast } = useToast()
  const { user } = useUser()
  const { aiProvider, handleAiProvider } = useAi()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [isPreviewModal, setIsPreviewModal] = useState<boolean>(false)
  const [isSaleModal, setIsSaleModal] = useState<boolean>(false)
  const [isSale, setIsSale] = useState<boolean>(!!data?.paidText)
  const [saleStatus, setSaleStatus] = useState<SaleStatus>(initSaleStatus)
  const [values, setValues] = useState<BlogCreateIn>(initData(channels, data))

  const isEdit = !!data
  const isPublishedAtEdit = !data || toDate(data.publishedAt) > toDate()
  const currency = data?.product?.price.currency ?? seller.currency
  const submitName = isEdit ? t('action.save') : t('action.create')
  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const categoryOptions = [{ label: t('manage.form.unselected'), value: '' }, ...categories.map((c) => ({ label: i18n.language === 'ja' ? c.jpName : c.enName, value: c.ulid }))]

  const handleBack = () => router.push('/manage/blog')
  const handlePreviewModal = () => setIsPreviewModal(!isPreviewModal)
  const handleSaleModal = () => setIsSaleModal(!isSaleModal)
  const handleSale = () => setIsSale(!isSale)
  const handlePromotion = () => setValues({ ...values, isPromotion: !values.isPromotion })
  const handleLimited = () => setValues({ ...values, isLimited: !values.isLimited })
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handlePublishedAt = (publishedAt: Date) => setValues({ ...values, publishedAt })
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleTitle = (title: string) => setValues((prev) => ({ ...prev, title }))
  const handleContent = (content: string) => setValues((prev) => ({ ...prev, content }))
  const handleFile = (file: File) => setValues({ ...values, thumbnail: file })
  const handleRichtext = (html: string) => setValues({ ...values, richtext: normalizeRichtext(html) })
  const handlePrice = (price: number) => setValues({ ...values, price })
  const handleStop = () => setSaleStatus(saleStatus === SaleStatus.Stopped ? SaleStatus.OnSale : SaleStatus.Stopped)
  const handlePaidText = (html: string) => setValues({ ...values, paidText: normalizeRichtext(html) })

  const handleCreate = async (request: BlogCreateIn) => {
    const ret = await postBlog(request)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    handleToast(Fetch.Save, false)
    router.push(`/manage/blog/${ret.value.ulid}`)
  }

  const handleUpdate = async (ulid: string, request: BlogUpdateIn) => {
    const ret = await putBlog(ulid, request)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageBlog(ulid) })
    handleToast(Fetch.Save, false)
    if (isSale) return
    setSaleStatus(SaleStatus.OnSale)
    setValues((prev) => ({ ...prev, ...freeValues }))
  }

  const handleSave = async () => {
    const { channelUlid, ...request } = isSale ? values : { ...values, ...freeValues }
    handleLoading(true)
    if (data) {
      await handleUpdate(data.ulid, { ...request, saleStatus: isSale ? saleStatus : SaleStatus.Free })
    } else {
      await handleCreate({ ...request, channelUlid })
    }
    handleLoading(false)
    setIsSaleModal(false)
  }

  const handleForm = async () => {
    const { channelUlid, ...request } = values
    const { categoryUlid, title, content, richtext, thumbnail } = request
    if (!validate({ channelUlid, categoryUlid, title, content, richtext, ...(!isEdit && { thumbnail }) })) return
    const paidError = isSale ? paidTextError(values.paidText, values.price) : ''
    if (paidError !== '') {
      handleToast(paidError, true)
      return
    }
    if (!isSale && (values.paidText !== '' || values.price !== 0)) {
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
    <Main title="Blog" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="">
        <VStack gap="8">
          <ToggleField label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <LimitedToggle channelUlid={values.channelUlid} isActive={values.isLimited} onClick={handleLimited} />
          <DateSelect label={t('manage.form.publishedAt')} value={values.publishedAt} mode="future" disabled={!isPublishedAtEdit} isTime onChange={handlePublishedAt} />
          <ToggleField label={t('manage.form.promotion')} isActive={values.isPromotion} onClick={handlePromotion} />
          <Select label={t('manage.form.channel')} value={values.channelUlid} name="channelUlid" options={channelOptions} full disabled={isEdit} onChange={handleSelect} />
          <Select label={t('manage.form.category')} value={values.categoryUlid} name="categoryUlid" error={error} options={categoryOptions} full required onChange={handleSelect} />
          {user.isAiConnected && <AiTitle richtext={values.richtext} provider={aiProvider} onTitle={handleTitle} onContent={handleContent} />}
          <Input label={t('manage.form.title')} value={values.title} name="title" error={error} maxLength={MEDIA_TITLE_MAX} required onChange={handleInput} />
          <Textarea label={t('manage.form.content')} value={values.content} name="content" error={error} maxHeight="m" required onChange={handleText} />
          <InputFile label={t('manage.form.thumbnail')} accept={IMAGE_ACCEPT} error={error} required={!isEdit} onChange={handleFile} />
          <TextEditor label={t('manage.form.richtext')} value={values.richtext} error={error} required isAi provider={aiProvider} onChange={handleRichtext} onProvider={handleAiProvider} />
          <SaleInput
            isSale={isSale}
            isStopped={saleStatus === SaleStatus.Stopped}
            price={values.price}
            currency={currency}
            isAvailable={seller.isAvailable || !!data?.paidText}
            isEnabled={seller.isEnabled || !!data?.paidText}
            onSale={handleSale}
            onPrice={handlePrice}
            onStop={data?.product ? handleStop : undefined}
          >
            <TextEditor label={t('manage.form.paidText')} value={values.paidText} context={values.richtext} isAi provider={aiProvider} onChange={handlePaidText} onProvider={handleAiProvider} />
          </SaleInput>
        </VStack>
      </form>
      <SaleOffModal open={isSaleModal} isEdit={isEdit} loading={loading} onClose={handleSaleModal} onAction={handleSave} />
      <BlogModal open={isPreviewModal} onClose={handlePreviewModal} richtext={values.richtext} paidText={isSale ? values.paidText : ''} isPromotion={values.isPromotion} />
    </Main>
  )
}
