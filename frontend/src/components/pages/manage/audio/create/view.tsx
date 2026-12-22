import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postAudio } from 'api/internal/media/create'
import { ChannelOut } from 'api/schema/channel'
import { AudioCreateIn, HiresOut } from 'api/schema/media'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { PaymentSellerOut } from 'api/schema/payment'
import { FetchError } from 'utils/constants/enum'
import { datetimeHour } from 'utils/functions/datetime'
import { previewUrl } from 'utils/functions/file'
import { flacHires, hiresError } from 'utils/functions/media/audio'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import InputFile from 'components/parts/Input/File'
import Textarea from 'components/parts/Input/Textarea'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import SaleInput from 'components/widgets/SaleInput'
import HiresFile from '../HiresFile'
import LyricEditor from '../LyricEditor'
import LyricHint from '../LyricHint'
import ManageMediaForm, { MediaFormValues } from '../../_container/MediaForm'

interface Props {
  channels: ChannelOut[]
  categories: CategoryOut[]
  seller: PaymentSellerOut
}

export default function AudioCreate(props: Props): React.JSX.Element {
  const { channels, categories, seller } = props

  const channelUlid = channels.find((c) => c.isDefault)!.ulid

  const router = useRouter()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [isModal, setIsModal] = useState<boolean>(false)
  const [audioUrl, setAudioUrl] = useState<string>('')
  const [isSale, setIsSale] = useState<boolean>(false)
  const [fileHires, setFileHires] = useState<HiresOut | undefined>(undefined)
  const [values, setValues] = useState<AudioCreateIn>({ channelUlid, categoryUlid: '', title: '', content: '', lyric: '', price: 0, isLimited: false, isPublished: true, publishedAt: datetimeHour() })

  const handleBack = () => router.push('/manage/audio')
  const handleModal = () => setIsModal(!isModal)
  const handleChannel = (channelUlid: string) => setValues({ ...values, channelUlid })
  const handleFields = (fields: Partial<MediaFormValues>) => setValues({ ...values, ...fields })
  const handleLyricText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, lyric: e.target.value })
  const handleImage = (file: File) => setValues({ ...values, thumbnail: file })
  const handlePrice = (price: number) => setValues({ ...values, price })

  const handleFile = (file: File) => {
    setValues({ ...values, audio: file })
    setAudioUrl(previewUrl(file, audioUrl))
  }

  const handleSale = () => {
    if (isSale) setValues({ ...values, price: 0, hires: undefined })
    setIsSale(!isSale)
  }

  const handleHires = async (file: File) => {
    setValues({ ...values, hires: file })
    setFileHires(await flacHires(file))
  }

  const handleLyric = (lyric: string) => {
    setValues({ ...values, lyric })
    setIsModal(false)
  }

  const handleForm = async () => {
    const { channelUlid, categoryUlid, title, content, thumbnail, audio } = values
    if (!validate({ channelUlid, categoryUlid, title, content, thumbnail, audio })) return
    const hiresMessage = isSale ? hiresError(values.hires ? fileHires : undefined, values.price) : ''
    if (hiresMessage !== '') {
      handleToast(hiresMessage, true)
      return
    }
    handleLoading(true)
    const ret = await postAudio(values)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push({ pathname: '/manage/audio', query: { channel: channelUlid } })
  }

  const button = (
    <HStack gap="4">
      <Button name={t('action.create')} color="green" size="s" loading={loading} onClick={handleForm} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Audio" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          <ManageMediaForm channels={channels} categories={categories} channelUlid={values.channelUlid} values={values} error={error} onChannel={handleChannel} onChange={handleFields} />
          <Textarea label={t('manage.form.lyric')} value={values.lyric} name="lyric" maxHeight="m" onChange={handleLyricText} />
          <LyricHint disabled={!values.audio} onClick={handleModal} />
          <InputFile label={t('manage.form.thumbnail')} accept="image/*" error={error} required onChange={handleImage} />
          <VStack gap="2">
            <InputFile label={t('manage.form.audio')} accept="audio/*" error={error} required onChange={handleFile} />
          </VStack>
          <SaleInput isSale={isSale} price={values.price} currency={seller.currency} isAvailable={seller.isAvailable} isEnabled={seller.isEnabled} onSale={handleSale} onPrice={handlePrice}>
            <HiresFile hires={fileHires} onChange={handleHires} />
          </SaleInput>
        </VStack>
      </form>
      {isModal && <LyricEditor src={audioUrl} lyric={values.lyric} onClose={handleModal} onApply={handleLyric} />}
    </Main>
  )
}
