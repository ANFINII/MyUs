import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { putVideo } from 'api/internal/media/update'
import { ChannelOut } from 'api/schema/channel'
import { VideoUpdateIn } from 'api/schema/media'
import { VideoOut } from 'api/schema/media'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { EncodeStatus, Fetch, FetchError } from 'utils/constants/enum'
import { MEDIA_TITLE_MAX } from 'utils/functions/common'
import { toDate } from 'utils/functions/datetime'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import { useVideoUpload } from 'components/hooks/useVideoUpload'
import Main from 'components/layout/Main'
import Alert from 'components/parts/Alert'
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
import PlanHint from 'components/widgets/PlanHint'

interface Props {
  channels: ChannelOut[]
  categories: CategoryOut[]
  data: VideoOut
}

export default function ManageVideoEdit(props: Props): React.JSX.Element {
  const { channels, categories, data } = props
  const { title, content, isAdShown, isLimited, isPublished, publishedAt, category } = data
  const categoryUlid = category.ulid

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { isUploading, percent, handleUpload } = useVideoUpload()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [video, setVideo] = useState<File>()
  const [values, setValues] = useState<VideoUpdateIn>({ categoryUlid, title, content, videoUpload: '', isAdShown, isLimited, isPublished, publishedAt })

  const isEncodeFailed = data.encodeStatus === EncodeStatus.Failed
  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const categoryOptions = [{ label: t('manage.form.unselected'), value: '' }, ...categories.map((c) => ({ label: c.jpName, value: c.ulid }))]
  const isPublishedAtEdit = toDate(publishedAt) > toDate()

  const handleBack = () => router.push('/manage/video')
  const handleAdShown = () => setValues({ ...values, isAdShown: !values.isAdShown })
  const handleLimited = () => setValues({ ...values, isLimited: !values.isLimited })
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handlePublishedAt = (publishedAt: Date) => setValues({ ...values, publishedAt })
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleFile = (file: File) => setValues({ ...values, thumbnail: file })
  const handleMovie = (file: File) => setVideo(file)

  const handleForm = async () => {
    const { categoryUlid, title, content } = values
    if (!validate(isEncodeFailed ? { categoryUlid, title, content, video } : { categoryUlid, title, content })) return
    let videoUpload = ''
    if (isEncodeFailed && video !== undefined) {
      const uploadRet = await handleUpload(video, data.channel.ulid)
      if (uploadRet.isErr()) {
        handleToast(errorMessage(uploadRet.error, FetchError.Put), true)
        return
      }
      videoUpload = uploadRet.value
    }
    handleLoading(true)
    const ret = await putVideo(data.ulid, { ...values, videoUpload })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    handleToast(Fetch.Save, false)
  }

  const button = (
    <HStack gap="4">
      <Button name={isUploading ? t('manage.button.uploading', { percent }) : t('action.save')} color="green" size="s" disabled={isUploading} loading={loading} onClick={handleForm} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Video" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          {isEncodeFailed && <Alert type="error">{t('manage.video.encodeFailedNotice')}</Alert>}
          <ToggleField label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <LimitedToggle channelUlid={data.channel.ulid} isActive={values.isLimited} onClick={handleLimited} />
          <DateSelect label={t('manage.form.publishedAt')} value={values.publishedAt} mode="future" disabled={!isPublishedAtEdit} isTime onChange={handlePublishedAt} />
          <Select label={t('manage.form.channel')} value={data.channel.ulid} name="channelUlid" options={channelOptions} full disabled />
          <Select label={t('manage.form.category')} value={values.categoryUlid} name="categoryUlid" error={error} options={categoryOptions} full required onChange={handleSelect} />
          <Input label={t('manage.form.title')} value={values.title} name="title" error={error} maxLength={MEDIA_TITLE_MAX} required onChange={handleInput} />
          <Textarea label={t('manage.form.content')} value={values.content} name="content" error={error} maxHeight="m" required onChange={handleText} />
          <InputFile label={t('manage.form.thumbnail')} accept="image/*" onChange={handleFile} />
          {isEncodeFailed && <InputFile label={t('manage.form.video')} accept="video/*" error={error} required onChange={handleMovie} />}
          <ToggleField label={t('manage.form.advertise')} isActive={values.isAdShown || !user.isVideoAdOff} disable={!user.isVideoAdOff} onClick={user.isVideoAdOff ? handleAdShown : undefined} />
          {!user.isVideoAdOff && <PlanHint text={t('manage.form.adPlanHint')} />}
        </VStack>
      </form>
    </Main>
  )
}
