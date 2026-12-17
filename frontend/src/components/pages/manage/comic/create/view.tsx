import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { ImageItem } from 'types/internal/media/common'
import { postComic } from 'api/internal/media/create'
import { ChannelOut } from 'api/schema/channel'
import { ComicCreateIn } from 'api/schema/media'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { PaymentSellerOut } from 'api/schema/payment'
import { FetchError } from 'utils/constants/enum'
import { MEDIA_TITLE_MAX } from 'utils/functions/common'
import { datetimeHour } from 'utils/functions/datetime'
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
}

export default function ComicCreate(props: Props): React.JSX.Element {
  const { channels, categories, seller } = props

  const channelUlid = channels.find((c) => c.isDefault)!.ulid

  const router = useRouter()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [isModal, setIsModal] = useState<boolean>(false)
  const [previewCover, setPreviewCover] = useState<string>('')
  const [cover, setCover] = useState<string>('')
  const [isSale, setIsSale] = useState<boolean>(false)
  const [pages, setPages] = useState<ImageItem[]>([])
  const [values, setValues] = useState<ComicCreateIn>({ channelUlid, categoryUlid: '', title: '', content: '', price: 0, freePages: 0, isLimited: false, isPublished: true, publishedAt: datetimeHour() })

  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const categoryOptions = [{ label: t('manage.form.unselected'), value: '' }, ...categories.map((c) => ({ label: c.jpName, value: c.ulid }))]

  const handleBack = () => router.push('/manage/comic')
  const handleLimited = () => setValues({ ...values, isLimited: !values.isLimited })
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handlePublishedAt = (publishedAt: Date) => setValues({ ...values, publishedAt })
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })

  const handleFile = (file: File) => {
    if (cover) URL.revokeObjectURL(cover)
    setCover(previewUrl(file))
    setValues({ ...values, thumbnail: file })
  }

  const handlePrice = (price: number) => setValues({ ...values, price })
  const handleFreePages = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, freePages: Number(e.target.value) })

  const handleModal = () => {
    if (isModal) {
      URL.revokeObjectURL(previewCover)
      setPreviewCover('')
    } else {
      setPreviewCover(values.thumbnail ? previewUrl(values.thumbnail) : '')
    }
    setIsModal(!isModal)
  }

  const handleSale = () => {
    if (isSale) setValues({ ...values, price: 0, freePages: 0 })
    setIsSale(!isSale)
  }

  const handleForm = async () => {
    const { channelUlid, categoryUlid, title, content, thumbnail } = values
    const files = pages.flatMap((page) => (page.file ? [page.file] : []))
    if (!validate({ channelUlid, categoryUlid, title, content, thumbnail, pages: files })) return
    const paidError = isSale ? paidPagesError(values.price, files.length, values.freePages) : ''
    if (paidError !== '') {
      handleToast(paidError, true)
      return
    }
    handleLoading(true)
    const ret = await postComic({ ...values, pages: files })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push({ pathname: '/manage/comic', query: { channel: channelUlid } })
  }

  const button = (
    <HStack gap="4">
      <Button color="purple" size="s" name={t('manage.button.preview')} onClick={handleModal} />
      <Button color="green" size="s" name={t('action.create')} loading={loading} onClick={handleForm} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Comic" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          <ToggleField label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <LimitedToggle channelUlid={values.channelUlid} isActive={values.isLimited} onClick={handleLimited} />
          <DateSelect label={t('manage.form.publishedAt')} value={values.publishedAt} mode="future" isTime onChange={handlePublishedAt} />
          <Select label={t('manage.form.channel')} name="channelUlid" value={values.channelUlid} options={channelOptions} full onChange={handleSelect} />
          <Select label={t('manage.form.category')} name="categoryUlid" value={values.categoryUlid} options={categoryOptions} full required error={error} onChange={handleSelect} />
          <Input label={t('manage.form.title')} name="title" maxLength={MEDIA_TITLE_MAX} required error={error} onChange={handleInput} />
          <Textarea label={t('manage.form.content')} name="content" maxHeight="m" required error={error} onChange={handleText} />
          <InputFile label={t('manage.form.thumbnail')} accept="image/*" required error={error} onChange={handleFile} />
          <ImageListEditor label={t('manage.form.pages')} addLabel={t('manage.form.pageAdd')} hint={t('manage.form.pageHint')} cover={cover} items={pages} required error={error} onChange={setPages} />
          <SaleInput isSale={isSale} price={values.price} currency={seller.currency} isAvailable={seller.isAvailable} isEnabled={seller.isEnabled} onSale={handleSale} onPrice={handlePrice}>
            <Input label={t('manage.form.freePages')} type="number" name="freePages" value={String(values.freePages)} onChange={handleFreePages} />
          </SaleInput>
        </VStack>
      </form>
      <ComicModal open={isModal} onClose={handleModal} pages={[previewCover, ...pages.map((page) => page.src)].filter((src) => src !== '')} />
    </Main>
  )
}
