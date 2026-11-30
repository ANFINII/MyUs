import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { CategoryOut } from 'types/internal/category'
import { ChannelOut } from 'types/internal/channel'
import { VideoCreateIn } from 'types/internal/media/input'
import { postVideoCreate } from 'api/internal/manage/create'
import { uploadVideo } from 'api/internal/manage/upload'
import { FetchError } from 'utils/constants/enum'
import { MEDIA_TITLE_MAX } from 'utils/functions/common'
import { datetimeHour } from 'utils/functions/datetime'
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
import SelectBox from 'components/parts/Input/SelectBox'
import Textarea from 'components/parts/Input/Textarea'
import ToggleCard from 'components/parts/Input/ToggleCard'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import LimitedToggle from 'components/widgets/LimitedToggle'
import PlanHint from 'components/widgets/PlanHint'
import style from '../../Form.module.scss'

interface Props {
  channels: ChannelOut[]
  categories: CategoryOut[]
}

export default function VideoCreate(props: Props): React.JSX.Element {
  const { channels, categories } = props

  const channelUlid = channels.find((c) => c.isDefault)!.ulid

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [isUploading, setIsUploading] = useState<boolean>(false)
  const [percent, setPercent] = useState<number>(0)
  const [video, setVideo] = useState<File>()
  const [values, setValues] = useState<VideoCreateIn>({ channelUlid, categoryUlid: '', isLimited: false, isPublished: true, publishedAt: datetimeHour(), isAdShown: true, title: '', content: '', videoUpload: '' })

  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const categoryOptions = [{ label: t('manage.form.unselected'), value: '' }, ...categories.map((c) => ({ label: c.jpName, value: c.ulid }))]

  const handleBack = () => router.push('/manage/video')
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleFile = (file: File) => setValues({ ...values, image: file })
  const handleMovie = (file: File) => setVideo(file)
  const handleLimited = () => setValues({ ...values, isLimited: !values.isLimited })
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handlePublishedAt = (publishedAt: Date) => setValues({ ...values, publishedAt })
  const handleAdShown = () => setValues({ ...values, isAdShown: !values.isAdShown })

  const handleForm = async () => {
    const { channelUlid, categoryUlid, title, content, image } = values
    if (!validate({ channelUlid, categoryUlid, title, content, image, video }) || video === undefined) return
    setPercent(0)
    setIsUploading(true)
    const uploadRet = await uploadVideo(video, channelUlid, setPercent)
    setIsUploading(false)
    if (uploadRet.isErr()) {
      handleToast(errorMessage(uploadRet.error, FetchError.Post), true)
      return
    }
    handleLoading(true)
    const ret = await postVideoCreate({ ...values, videoUpload: uploadRet.value })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push({ pathname: '/manage/video', query: { channel: channelUlid } })
  }

  const button = (
    <HStack gap="4">
      <Button color="green" size="s" name={isUploading ? t('manage.button.uploading', { percent }) : t('action.create')} disabled={isUploading} loading={loading} onClick={handleForm} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Video" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          <ToggleCard label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <LimitedToggle channelUlid={values.channelUlid} isActive={values.isLimited} onClick={handleLimited} />
          <DateSelect label={t('manage.form.publishedAt')} value={values.publishedAt} mode="future" isTime onChange={handlePublishedAt} />
          <SelectBox label={t('manage.form.channel')} name="channelUlid" value={values.channelUlid} options={channelOptions} onChange={handleSelect} />
          <SelectBox label={t('manage.form.category')} name="categoryUlid" value={values.categoryUlid} options={categoryOptions} required error={error} onChange={handleSelect} />
          <Input label={t('manage.form.title')} name="title" maxLength={MEDIA_TITLE_MAX} required error={error} onChange={handleInput} />
          <Textarea label={t('manage.form.content')} name="content" className={style.content} required error={error} onChange={handleText} />
          <InputFile label={t('manage.form.thumbnail')} accept="image/*" required error={error} onChange={handleFile} />
          <InputFile label={t('manage.form.video')} accept="video/*" required error={error} onChange={handleMovie} />
          <ToggleCard label={t('manage.form.advertise')} isActive={values.isAdShown || !user.isVideoAdOff} disable={!user.isVideoAdOff} onClick={user.isVideoAdOff ? handleAdShown : undefined} />
          {!user.isVideoAdOff && <PlanHint text={t('manage.form.adPlanHint')} />}
        </VStack>
      </form>
    </Main>
  )
}
