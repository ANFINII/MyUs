import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { CategoryOut } from 'types/internal/category'
import { ChannelOut } from 'types/internal/channel'
import { BlogCreateIn } from 'types/internal/media/input'
import { PaymentSellerOut } from 'types/internal/payment'
import { postBlogCreate } from 'api/internal/manage/create'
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
import SelectBox from 'components/parts/Input/SelectBox'
import Textarea from 'components/parts/Input/Textarea'
import ToggleCard from 'components/parts/Input/ToggleCard'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import LimitedToggle from 'components/widgets/LimitedToggle'
import BlogModal from 'components/widgets/Modal/Blog'
import SaleInput from 'components/widgets/SaleInput'
import TextEditor from 'components/widgets/TextEditor'
import style from '../../Form.module.scss'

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
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleFile = (file: File) => setValues({ ...values, image: file })
  const handlePromotion = () => setValues({ ...values, isPromotion: !values.isPromotion })
  const handleLimited = () => setValues({ ...values, isLimited: !values.isLimited })
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handlePublishedAt = (publishedAt: Date) => setValues({ ...values, publishedAt })
  const handleSale = () => setIsSale(!isSale)
  const handlePaidText = (html: string) => setValues({ ...values, paidText: normalizeRichtext(html) })
  const handlePrice = (price: number) => setValues({ ...values, price })

  const handleRichtext = (html: string) => {
    const richtext = normalizeRichtext(html)
    setValues({ ...values, richtext })
  }

  const handleForm = async () => {
    const { channelUlid, categoryUlid, title, content, richtext, image } = values
    if (!validate({ channelUlid, categoryUlid, title, content, richtext, image })) return
    const paidError = isSale ? paidTextError(values.paidText, values.price) : ''
    if (paidError !== '') {
      handleToast(paidError, true)
      return
    }
    const request = isSale ? values : { ...values, paidText: '', price: 0 }
    handleLoading(true)
    const ret = await postBlogCreate(request)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push({ pathname: '/manage/blog', query: { channel: channelUlid } })
  }

  const button = (
    <HStack gap="4">
      <Button color="purple" size="s" name={t('manage.button.preview')} onClick={handleModal} />
      <Button color="green" size="s" name={t('action.create')} loading={loading} onClick={handleForm} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Blog" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="">
        <VStack gap="8">
          <ToggleCard label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <LimitedToggle channelUlid={values.channelUlid} isActive={values.isLimited} onClick={handleLimited} />
          <DateSelect label={t('manage.form.publishedAt')} value={values.publishedAt} mode="future" isTime onChange={handlePublishedAt} />
          <ToggleCard label={t('manage.form.promotion')} isActive={values.isPromotion} onClick={handlePromotion} />
          <SelectBox label={t('manage.form.channel')} name="channelUlid" value={values.channelUlid} options={channelOptions} onChange={handleSelect} />
          <SelectBox label={t('manage.form.category')} name="categoryUlid" value={values.categoryUlid} options={categoryOptions} required error={error} onChange={handleSelect} />
          <Input label={t('manage.form.title')} name="title" maxLength={MEDIA_TITLE_MAX} required error={error} onChange={handleInput} />
          <Textarea label={t('manage.form.content')} name="content" className={style.content} required error={error} onChange={handleText} />
          <InputFile label={t('manage.form.thumbnail')} accept="image/*" required error={error} onChange={handleFile} />
          <TextEditor label={t('manage.form.richtext')} value={values.richtext} required error={error} onChange={handleRichtext} />
          <SaleInput
            isSale={isSale}
            price={values.price}
            currency={seller.currency}
            isAvailable={seller.isAvailable}
            isEnabled={seller.isEnabled}
            onSale={handleSale}
            onPrice={handlePrice}
          >
            <TextEditor label={t('manage.form.paidText')} value={values.paidText} onChange={handlePaidText} />
          </SaleInput>
        </VStack>
      </form>
      <BlogModal open={isModal} onClose={handleModal} richtext={values.richtext} paidText={isSale ? values.paidText : ''} isPromotion={values.isPromotion} />
    </Main>
  )
}
