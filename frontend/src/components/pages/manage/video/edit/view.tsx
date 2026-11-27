import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { Category } from 'types/internal/category'
import { Channel } from 'types/internal/channel'
import { VideoUpdateIn } from 'types/internal/media/input'
import { Video } from 'types/internal/media/output'
import { putManageVideo } from 'api/internal/manage/update'
import { uploadVideo } from 'api/internal/manage/upload'
import { EncodeStatus, Fetch, FetchError } from 'utils/constants/enum'
import { MEDIA_TITLE_MAX } from 'utils/functions/common'
import { dateLocal, datetimeLocal, toDate } from 'utils/functions/datetime'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Alert from 'components/parts/Alert'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import DatePicker from 'components/parts/Input/DatePicker'
import InputFile from 'components/parts/Input/File'
import SelectBox from 'components/parts/Input/SelectBox'
import Textarea from 'components/parts/Input/Textarea'
import ToggleCard from 'components/parts/Input/ToggleCard'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import PlanHint from 'components/widgets/PlanHint'
import style from '../../Form.module.scss'

interface Props {
  channels: Channel[]
  categories: Category[]
  data: Video
}

export default function ManageVideoEdit(props: Props): React.JSX.Element {
  const { channels, categories, data } = props
  const { title, content, isAdvertise, isPublished, publishedAt, category } = data
  const categoryUlid = category.ulid

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [isUploading, setIsUploading] = useState<boolean>(false)
  const [percent, setPercent] = useState<number>(0)
  const [video, setVideo] = useState<File>()
  const [values, setValues] = useState<VideoUpdateIn>({ title, content, isPublished, publishedAt, isAdvertise, videoUpload: '', categoryUlid })

  const isEncodeFailed = data.encodeStatus === EncodeStatus.Failed
  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const categoryOptions = [{ label: t('manage.form.unselected'), value: '' }, ...categories.map((c) => ({ label: c.jpName, value: c.ulid }))]
  const isPublishedAtEdit = toDate(publishedAt) > toDate()

  const handleBack = () => router.push('/manage/video')
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleFile = (file: File) => setValues({ ...values, image: file })
  const handleMovie = (file: File) => setVideo(file)
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handlePublishedAt = (publishedAt: string) => setValues({ ...values, publishedAt: toDate(publishedAt) })
  const handleAdvertise = () => setValues({ ...values, isAdvertise: !values.isAdvertise })

  const handleForm = async () => {
    const { categoryUlid, title, content } = values
    if (!validate(isEncodeFailed ? { categoryUlid, title, content, video } : { categoryUlid, title, content })) return
    let videoUpload = ''
    if (isEncodeFailed && video !== undefined) {
      setPercent(0)
      setIsUploading(true)
      const uploadRet = await uploadVideo(video, data.channel.ulid, setPercent)
      setIsUploading(false)
      if (uploadRet.isErr()) {
        handleToast(errorMessage(uploadRet.error, FetchError.Put), true)
        return
      }
      videoUpload = uploadRet.value
    }
    handleLoading(true)
    const ret = await putManageVideo(data.ulid, { ...values, videoUpload })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    handleToast(Fetch.Save, false)
  }

  const button = (
    <HStack gap="4">
      <Button color="green" size="s" name={isUploading ? t('manage.button.uploading', { percent }) : t('manage.button.save')} disabled={isUploading} loading={loading} onClick={handleForm} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Video" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          {isEncodeFailed && <Alert type="error">{t('manage.video.encodeFailedNotice')}</Alert>}
          <ToggleCard label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <DatePicker
            label={t('manage.form.publishedAt')}
            name="publishedAt"
            value={datetimeLocal(values.publishedAt)}
            onChange={handlePublishedAt}
            minDate={dateLocal()}
            disabled={!isPublishedAtEdit}
            isTime
          />
          <SelectBox label={t('manage.form.channel')} name="channelUlid" value={data.channel.ulid} options={channelOptions} disabled />
          <SelectBox label={t('manage.form.category')} name="categoryUlid" value={values.categoryUlid} options={categoryOptions} required error={error} onChange={handleSelect} />
          <Input label={t('manage.form.title')} name="title" maxLength={MEDIA_TITLE_MAX} value={values.title} required error={error} onChange={handleInput} />
          <Textarea label={t('manage.form.content')} name="content" className={style.content} value={values.content} required error={error} onChange={handleText} />
          <InputFile label={t('manage.form.thumbnail')} accept="image/*" required error={error} onChange={handleFile} />
          {isEncodeFailed && <InputFile label={t('manage.form.video')} accept="video/*" required error={error} onChange={handleMovie} />}
          <ToggleCard label={t('manage.form.advertise')} isActive={values.isAdvertise || !user.isVideoAdvertiseOff} disable={!user.isVideoAdvertiseOff} onClick={user.isVideoAdvertiseOff ? handleAdvertise : undefined} />
          {!user.isVideoAdvertiseOff && <PlanHint text={t('manage.form.advertisePlanHint')} />}
        </VStack>
      </form>
    </Main>
  )
}
