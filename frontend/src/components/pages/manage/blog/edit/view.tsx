import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { putBlog } from 'api/internal/media/update'
import { ChannelOut } from 'api/schema/channel'
import { BlogUpdateIn } from 'api/schema/media'
import { BlogOut } from 'api/schema/media'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { PaymentSellerOut } from 'api/schema/payment'
import { Fetch, FetchError, SaleStatus } from 'utils/constants/enum'
import { MEDIA_TITLE_MAX } from 'utils/functions/common'
import { toDate } from 'utils/functions/datetime'
import { blogUpdateIn, normalizeRichtext } from 'utils/functions/media/blog'
import { paidTextError } from 'utils/functions/price'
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
import SaleInput from 'components/widgets/SaleInput'
import TextEditor from 'components/widgets/TextEditor'

interface Props {
  channels: ChannelOut[]
  categories: CategoryOut[]
  seller: PaymentSellerOut
  data: BlogOut
}

export default function ManageBlogEdit(props: Props): React.JSX.Element {
  const { channels, categories, seller, data } = props
  const { paidText, publishedAt } = data
  const currency = data.product?.price.currency ?? seller.currency

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isSale, setIsSale] = useState<boolean>(paidText !== '')
  const [values, setValues] = useState<BlogUpdateIn>(blogUpdateIn(data))

  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const categoryOptions = [{ label: t('manage.form.unselected'), value: '' }, ...categories.map((c) => ({ label: c.jpName, value: c.ulid }))]
  const isPublishedAtEdit = toDate(publishedAt) > toDate()

  const handleBack = () => router.push('/manage/blog')
  const handleModal = () => setIsModal(!isModal)
  const handlePromotion = () => setValues({ ...values, isPromotion: !values.isPromotion })
  const handleLimited = () => setValues({ ...values, isLimited: !values.isLimited })
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handlePublishedAt = (publishedAt: Date) => setValues({ ...values, publishedAt })
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleFile = (file: File) => setValues({ ...values, thumbnail: file })
  const handlePrice = (price: number) => setValues({ ...values, price })
  const handleStop = () => setValues({ ...values, saleStatus: values.saleStatus === SaleStatus.Stopped ? SaleStatus.OnSale : SaleStatus.Stopped })
  const handlePaidText = (html: string) => setValues({ ...values, paidText: normalizeRichtext(html) })

  const handleRichtext = (html: string) => {
    const richtext = normalizeRichtext(html)
    setValues({ ...values, richtext })
  }

  const handleSale = () => {
    const sale = isSale ? { saleStatus: SaleStatus.Free, paidText: '', price: 0 } : { saleStatus: SaleStatus.OnSale }
    setValues({ ...values, ...sale })
    setIsSale(!isSale)
  }

  const save = async (): Promise<boolean> => {
    const { categoryUlid, title, content, richtext } = values
    if (!validate({ categoryUlid, title, content, richtext })) return false
    const paidError = isSale ? paidTextError(values.paidText, values.price) : ''
    if (paidError !== '') {
      handleToast(paidError, true)
      return false
    }
    handleLoading(true)
    const ret = await putBlog(data.ulid, values)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return false
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageBlog(data.ulid) })
    handleToast(Fetch.Save, false)
    return true
  }

  const handleForm = async () => {
    await save()
  }

  const handleAiPage = async (field: 'richtext' | 'paidText') => {
    if (!(await save())) return
    await router.push({ pathname: `/manage/blog/${data.ulid}/ai`, query: { field } })
  }

  const handleAiRichtext = () => handleAiPage('richtext')
  const handleAiPaidText = () => handleAiPage('paidText')

  const button = (
    <HStack gap="4">
      <Button color="purple" size="s" name={t('manage.button.preview')} onClick={handleModal} />
      <Button color="purple" size="s" name={t('manage.button.aiProofread')} disabled={!user.isAiConnected} loading={loading} onClick={handleAiRichtext} />
      <Button color="green" size="s" name={t('action.save')} loading={loading} onClick={handleForm} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Blog" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="">
        <VStack gap="8">
          <ToggleField label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <LimitedToggle channelUlid={data.channel.ulid} isActive={values.isLimited} onClick={handleLimited} />
          <DateSelect label={t('manage.form.publishedAt')} value={values.publishedAt} mode="future" disabled={!isPublishedAtEdit} isTime onChange={handlePublishedAt} />
          <ToggleField label={t('manage.form.promotion')} isActive={values.isPromotion} onClick={handlePromotion} />
          <Select label={t('manage.form.channel')} name="channelUlid" value={data.channel.ulid} options={channelOptions} full disabled />
          <Select label={t('manage.form.category')} name="categoryUlid" value={values.categoryUlid} options={categoryOptions} full required error={error} onChange={handleSelect} />
          <Input label={t('manage.form.title')} name="title" maxLength={MEDIA_TITLE_MAX} value={values.title} required error={error} onChange={handleInput} />
          <Textarea label={t('manage.form.content')} name="content" maxHeight="m" value={values.content} required error={error} onChange={handleText} />
          <InputFile label={t('manage.form.thumbnail')} accept="image/*" onChange={handleFile} />
          <TextEditor label={t('manage.form.richtext')} value={values.richtext} required isAi error={error} onAiPage={handleAiRichtext} onChange={handleRichtext} />
          <SaleInput
            isSale={isSale}
            isStopped={values.saleStatus === SaleStatus.Stopped}
            price={values.price}
            currency={currency}
            isAvailable={seller.isAvailable || paidText !== ''}
            isEnabled={seller.isEnabled || paidText !== ''}
            onSale={handleSale}
            onPrice={handlePrice}
            onStop={data.product ? handleStop : undefined}
          >
            <TextEditor label={t('manage.form.paidText')} value={values.paidText} isAi onAiPage={handleAiPaidText} onChange={handlePaidText} />
          </SaleInput>
        </VStack>
      </form>
      <BlogModal open={isModal} onClose={handleModal} richtext={values.richtext} paidText={isSale ? values.paidText : ''} isPromotion={values.isPromotion} />
    </Main>
  )
}
