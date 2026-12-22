import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postBlog } from 'api/internal/media/create'
import { ChannelOut } from 'api/schema/channel'
import { BlogCreateIn } from 'api/schema/media'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { PaymentSellerOut } from 'api/schema/payment'
import { FetchError } from 'utils/constants/enum'
import { MEDIA_TITLE_MAX } from 'utils/functions/common'
import { datetimeHour } from 'utils/functions/datetime'
import { normalizeRichtext } from 'utils/functions/media/blog'
import { paidTextError } from 'utils/functions/price'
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
import BlogModal from 'components/widgets/Modal/Blog'
import SaleInput from 'components/widgets/SaleInput'
import TextEditor from 'components/widgets/TextEditor'

const initBlog = { categoryUlid: '', isLimited: false, isPublished: true, title: '', content: '', richtext: '', paidText: '', price: 0, isPromotion: false }

interface Props {
  channels: ChannelOut[]
  categories: CategoryOut[]
  seller: PaymentSellerOut
}

export default function BlogCreate(props: Props): React.JSX.Element {
  const { channels, categories, seller } = props

  const channelUlid = channels.find((c) => c.isDefault)!.ulid

  const router = useRouter()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isSale, setIsSale] = useState<boolean>(false)
  const [values, setValues] = useState<BlogCreateIn>({ ...initBlog, channelUlid, publishedAt: datetimeHour() })

  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const categoryOptions = [{ label: t('manage.form.unselected'), value: '' }, ...categories.map((c) => ({ label: c.jpName, value: c.ulid }))]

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
  const handlePaidText = (html: string) => setValues({ ...values, paidText: normalizeRichtext(html) })

  const handleRichtext = (html: string) => {
    const richtext = normalizeRichtext(html)
    setValues({ ...values, richtext })
  }

  const handleSale = () => {
    if (isSale) setValues({ ...values, paidText: '', price: 0 })
    setIsSale(!isSale)
  }

  const handleForm = async () => {
    const { channelUlid, categoryUlid, title, content, richtext, thumbnail } = values
    if (!validate({ channelUlid, categoryUlid, title, content, richtext, thumbnail })) return
    const paidError = isSale ? paidTextError(values.paidText, values.price) : ''
    if (paidError !== '') {
      handleToast(paidError, true)
      return
    }
    handleLoading(true)
    const ret = await postBlog(values)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push({ pathname: '/manage/blog', query: { channel: channelUlid } })
  }

  const button = (
    <HStack gap="4">
      <Button name={t('manage.button.preview')} color="purple" size="s" onClick={handleModal} />
      <Button name={t('action.create')} color="green" size="s" loading={loading} onClick={handleForm} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Blog" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="">
        <VStack gap="8">
          <ToggleField label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <LimitedToggle channelUlid={values.channelUlid} isActive={values.isLimited} onClick={handleLimited} />
          <DateSelect label={t('manage.form.publishedAt')} value={values.publishedAt} mode="future" isTime onChange={handlePublishedAt} />
          <ToggleField label={t('manage.form.promotion')} isActive={values.isPromotion} onClick={handlePromotion} />
          <Select label={t('manage.form.channel')} value={values.channelUlid} name="channelUlid" options={channelOptions} full onChange={handleSelect} />
          <Select label={t('manage.form.category')} value={values.categoryUlid} name="categoryUlid" error={error} options={categoryOptions} full required onChange={handleSelect} />
          <Input label={t('manage.form.title')} name="title" error={error} maxLength={MEDIA_TITLE_MAX} required onChange={handleInput} />
          <Textarea label={t('manage.form.content')} name="content" error={error} maxHeight="m" required onChange={handleText} />
          <InputFile label={t('manage.form.thumbnail')} accept="image/*" error={error} required onChange={handleFile} />
          <TextEditor label={t('manage.form.richtext')} value={values.richtext} error={error} required isAi onChange={handleRichtext} />
          <SaleInput
            isSale={isSale}
            price={values.price}
            currency={seller.currency}
            isAvailable={seller.isAvailable}
            isEnabled={seller.isEnabled}
            onSale={handleSale}
            onPrice={handlePrice}
          >
            <TextEditor label={t('manage.form.paidText')} value={values.paidText} isAi onChange={handlePaidText} />
          </SaleInput>
        </VStack>
      </form>
      <BlogModal open={isModal} onClose={handleModal} richtext={values.richtext} paidText={isSale ? values.paidText : ''} isPromotion={values.isPromotion} />
    </Main>
  )
}
