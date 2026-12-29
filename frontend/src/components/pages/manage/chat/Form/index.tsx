import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { postChat } from 'api/internal/media/create'
import { putChat } from 'api/internal/media/update'
import { ChannelOut } from 'api/schema/channel'
import { ChatCreateIn, ChatUpdateIn, ChatOut } from 'api/schema/media'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { PaymentSellerOut } from 'api/schema/payment'
import { Fetch, FetchError, ProductStatus, SaleStatus } from 'utils/constants/enum'
import { MEDIA_TITLE_MAX } from 'utils/functions/common'
import { datetimeHour, daysBefore, daysUntil, toDate } from 'utils/functions/datetime'
import { IMAGE_ACCEPT } from 'utils/functions/media/common'
import { CHAT_SALE_GAP_DAYS, chatPriceError } from 'utils/functions/price'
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
import LimitedToggle from 'components/widgets/LimitedToggle'
import SaleOffModal from 'components/widgets/Modal/SaleOff'
import SaleInput from 'components/widgets/SaleInput'

const initData = (channels: ChannelOut[], data?: ChatOut): ChatCreateIn => ({
  channelUlid: data?.channel.ulid ?? channels.find((c) => c.isDefault)!.ulid,
  categoryUlid: data?.category.ulid ?? '',
  title: data?.title ?? '',
  content: data?.content ?? '',
  price: data?.product?.price.amount ?? 0,
  endsOn: data?.endsOn,
  saleEndsOn: data?.saleEndsOn,
  isLimited: data?.isLimited ?? false,
  isPublished: data?.isPublished ?? true,
  publishedAt: data?.publishedAt ?? datetimeHour(),
})

const freeValues = { price: 0, saleEndsOn: undefined }

interface Props {
  channels: ChannelOut[]
  categories: CategoryOut[]
  seller: PaymentSellerOut
  data?: ChatOut
}

export default function ManageChatForm(props: Props): React.JSX.Element {
  const { channels, categories, seller, data } = props
  const initSaleStatus = data?.product?.status === ProductStatus.Stopped ? SaleStatus.Stopped : SaleStatus.OnSale

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isSale, setIsSale] = useState<boolean>(!!data?.product)
  const [saleStatus, setSaleStatus] = useState<SaleStatus>(initSaleStatus)
  const [values, setValues] = useState<ChatCreateIn>(initData(channels, data))

  const isEdit = !!data
  const isPublishedAtEdit = !data || toDate(data.publishedAt) > toDate()
  const currency = data?.product?.price.currency ?? seller.currency
  const submitName = isEdit ? t('action.save') : t('action.create')
  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const categoryOptions = [{ label: t('manage.form.unselected'), value: '' }, ...categories.map((c) => ({ label: i18n.language === 'ja' ? c.jpName : c.enName, value: c.ulid }))]

  const handleBack = () => router.push('/manage/chat')
  const handleModal = () => setIsModal(!isModal)
  const handleSale = () => setIsSale(!isSale)
  const handleLimited = () => setValues({ ...values, isLimited: !values.isLimited })
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handlePublishedAt = (publishedAt: Date) => setValues({ ...values, publishedAt })
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleEndsOn = (endsOn: Date) => setValues({ ...values, endsOn })
  const handleEndsOnClear = () => setValues({ ...values, endsOn: undefined })
  const handleThumbnail = (file: File) => setValues({ ...values, thumbnail: file })
  const handlePrice = (price: number) => setValues({ ...values, price })
  const handleStop = () => setSaleStatus(saleStatus === SaleStatus.Stopped ? SaleStatus.OnSale : SaleStatus.Stopped)
  const handleSaleEndsOn = (saleEndsOn: Date) => setValues({ ...values, saleEndsOn })
  const handleSaleEndsOnClear = () => setValues({ ...values, saleEndsOn: undefined })

  const handleCreate = async (request: ChatCreateIn) => {
    const ret = await postChat(request)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    handleToast(Fetch.Save, false)
    router.push(`/manage/chat/${ret.value.ulid}`)
  }

  const handleUpdate = async (ulid: string, request: ChatUpdateIn) => {
    const ret = await putChat(ulid, request)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageChat(ulid) })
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
    setIsModal(false)
  }

  const handleForm = async () => {
    const { channelUlid, ...request } = values
    const { categoryUlid, title, content, thumbnail } = request
    if (!validate({ channelUlid, categoryUlid, title, content, ...(!isEdit && { thumbnail }) })) return
    const priceError = isSale ? chatPriceError(values.price, values.publishedAt, values.endsOn, values.saleEndsOn) : ''
    if (priceError !== '') {
      handleToast(priceError, true)
      return
    }
    if (!isSale && (values.price !== 0 || !!values.saleEndsOn)) {
      handleModal()
      return
    }
    await handleSave()
  }

  const button = (
    <HStack gap="4">
      <Button name={submitName} color="green" size="s" loading={loading} onClick={handleForm} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  const saleMaxDate = values.endsOn && daysUntil(values.endsOn) >= CHAT_SALE_GAP_DAYS ? daysBefore(values.endsOn, CHAT_SALE_GAP_DAYS) : values.endsOn

  return (
    <Main title="Chat" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          <ToggleField label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <LimitedToggle channelUlid={values.channelUlid} isActive={values.isLimited} onClick={handleLimited} />
          <DateSelect label={t('manage.form.publishedAt')} value={values.publishedAt} mode="future" disabled={!isPublishedAtEdit} isTime onChange={handlePublishedAt} />
          <Select label={t('manage.form.channel')} value={values.channelUlid} name="channelUlid" options={channelOptions} full disabled={isEdit} onChange={handleSelect} />
          <Select label={t('manage.form.category')} value={values.categoryUlid} name="categoryUlid" error={error} options={categoryOptions} full required onChange={handleSelect} />
          <Input label={t('manage.form.title')} value={values.title} name="title" error={error} maxLength={MEDIA_TITLE_MAX} required onChange={handleInput} />
          <Textarea label={t('manage.form.content')} value={values.content} name="content" error={error} maxHeight="m" required onChange={handleText} />
          <DateSelect label={t('manage.form.period')} value={values.endsOn} mode="future" onChange={handleEndsOn} onClear={handleEndsOnClear} />
          <InputFile label={t('manage.form.thumbnail')} accept={IMAGE_ACCEPT} error={error} required={!isEdit} onChange={handleThumbnail} />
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
            <DateSelect label={t('manage.form.salePeriod')} value={values.saleEndsOn} mode="future" maxDate={saleMaxDate} onChange={handleSaleEndsOn} onClear={handleSaleEndsOnClear} />
          </SaleInput>
        </VStack>
      </form>
      <SaleOffModal open={isModal} isEdit={isEdit} loading={loading} onClose={handleModal} onAction={handleSave} />
    </Main>
  )
}
