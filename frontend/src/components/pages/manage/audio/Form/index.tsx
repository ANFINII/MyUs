import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { postAudio } from 'api/internal/media/create'
import { putAudio } from 'api/internal/media/update'
import { ChannelOut } from 'api/schema/channel'
import { AudioCreateIn, AudioUpdateIn, AudioOut, HiresOut } from 'api/schema/media'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { PaymentSellerOut } from 'api/schema/payment'
import { Fetch, FetchError, ProductStatus, SaleStatus } from 'utils/constants/enum'
import { MEDIA_TITLE_MAX } from 'utils/functions/common'
import { datetimeHour, toDate } from 'utils/functions/datetime'
import { previewUrl } from 'utils/functions/file'
import { flacHires, hiresError } from 'utils/functions/media/audio'
import { categoryName, IMAGE_ACCEPT } from 'utils/functions/media/common'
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
import HiresFile from '../HiresFile'
import LyricEditor from '../LyricEditor'
import LyricHint from '../LyricHint'

const initData = (channels: ChannelOut[], data?: AudioOut): AudioCreateIn => ({
  channelUlid: data?.channel.ulid ?? channels.find((c) => c.isDefault)!.ulid,
  categoryUlid: data?.category.ulid ?? '',
  title: data?.title ?? '',
  content: data?.content ?? '',
  lyric: data?.lyric ?? '',
  price: data?.product?.price.amount ?? 0,
  isLimited: data?.isLimited ?? false,
  isPublished: data?.isPublished ?? true,
  publishedAt: data?.publishedAt ?? datetimeHour(),
})

const freeValues = { price: 0, hires: undefined }

interface Props {
  channels: ChannelOut[]
  categories: CategoryOut[]
  seller: PaymentSellerOut
  data?: AudioOut
}

export default function ManageAudioForm(props: Props): React.JSX.Element {
  const { channels, categories, seller, data } = props
  const initSaleStatus = data?.product?.status === ProductStatus.Stopped ? SaleStatus.Stopped : SaleStatus.OnSale

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [isLyricModal, setIsLyricModal] = useState<boolean>(false)
  const [isSaleModal, setIsSaleModal] = useState<boolean>(false)
  const [isSale, setIsSale] = useState<boolean>(!!data?.product)
  const [audioUrl, setAudioUrl] = useState<string>('')
  const [saleStatus, setSaleStatus] = useState<SaleStatus>(initSaleStatus)
  const [fileHires, setFileHires] = useState<HiresOut>()
  const [values, setValues] = useState<AudioCreateIn>(initData(channels, data))

  const isEdit = !!data
  const isPublishedAtEdit = !data || toDate(data.publishedAt) > toDate()
  const currency = data?.product?.price.currency ?? seller.currency
  const hires = values.hires ? fileHires : data?.hires
  const submitName = isEdit ? t('action.save') : t('action.create')
  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const categoryOptions = [{ label: t('manage.form.unselected'), value: '' }, ...categories.map((c) => ({ label: categoryName(c, i18n.language), value: c.ulid }))]

  const handleBack = () => router.push('/manage/audio')
  const handleLyricModal = () => setIsLyricModal(!isLyricModal)
  const handleSaleModal = () => setIsSaleModal(!isSaleModal)
  const handleSale = () => setIsSale(!isSale)
  const handleLimited = () => setValues({ ...values, isLimited: !values.isLimited })
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handlePublishedAt = (publishedAt: Date) => setValues({ ...values, publishedAt })
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleImage = (file: File) => setValues({ ...values, thumbnail: file })
  const handlePrice = (price: number) => setValues({ ...values, price })
  const handleStop = () => setSaleStatus(saleStatus === SaleStatus.Stopped ? SaleStatus.OnSale : SaleStatus.Stopped)

  const handleFile = (file: File) => {
    setValues({ ...values, audio: file })
    setAudioUrl(previewUrl(file, audioUrl))
  }

  const handleHires = async (file: File) => {
    setValues({ ...values, hires: file })
    setFileHires(await flacHires(file))
  }

  const handleLyric = (lyric: string) => {
    setValues({ ...values, lyric })
    setIsLyricModal(false)
  }

  const handleCreate = async (request: AudioCreateIn) => {
    const ret = await postAudio(request)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    handleToast(Fetch.Save, false)
    router.push(`/manage/audio/${ret.value.ulid}`)
  }

  const handleUpdate = async (ulid: string, request: AudioUpdateIn) => {
    const ret = await putAudio(ulid, request)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageAudio(ulid) })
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
    const { categoryUlid, title, content, thumbnail, audio } = request
    if (!validate({ channelUlid, categoryUlid, title, content, ...(!isEdit && { thumbnail, audio }) })) return
    const hiresMessage = isSale ? hiresError(hires, values.price) : ''
    if (hiresMessage !== '') {
      handleToast(hiresMessage, true)
      return
    }
    if (!isSale && (values.price !== 0 || !!hires)) {
      handleSaleModal()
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

  return (
    <Main title="Audio" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          <ToggleField label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <LimitedToggle channelUlid={values.channelUlid} isActive={values.isLimited} onClick={handleLimited} />
          <DateSelect label={t('manage.form.publishedAt')} value={values.publishedAt} mode="future" disabled={!isPublishedAtEdit} isTime onChange={handlePublishedAt} />
          <Select label={t('manage.form.channel')} value={values.channelUlid} name="channelUlid" options={channelOptions} full disabled={isEdit} onChange={handleSelect} />
          <Select label={t('manage.form.category')} value={values.categoryUlid} name="categoryUlid" error={error} options={categoryOptions} full required onChange={handleSelect} />
          <Input label={t('manage.form.title')} value={values.title} name="title" error={error} maxLength={MEDIA_TITLE_MAX} required onChange={handleInput} />
          <Textarea label={t('manage.form.content')} value={values.content} name="content" error={error} maxHeight="m" required onChange={handleText} />
          <Textarea label={t('manage.form.lyric')} value={values.lyric} name="lyric" maxHeight="m" onChange={handleText} />
          <LyricHint disabled={!isEdit && !values.audio} onClick={handleLyricModal} />
          <InputFile label={t('manage.form.thumbnail')} accept={IMAGE_ACCEPT} error={error} required={!isEdit} onChange={handleImage} />
          <InputFile label={t('manage.form.audio')} accept="audio/*" error={error} required={!isEdit} onChange={handleFile} />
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
            <HiresFile file={values.hires} hires={hires} onChange={handleHires} />
          </SaleInput>
        </VStack>
      </form>
      <SaleOffModal open={isSaleModal} isEdit={isEdit} loading={loading} onClose={handleSaleModal} onAction={handleSave} />
      {isLyricModal && <LyricEditor src={audioUrl || (data?.audio ?? '')} lyric={values.lyric} onClose={handleLyricModal} onApply={handleLyric} />}
    </Main>
  )
}
