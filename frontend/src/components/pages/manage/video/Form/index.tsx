import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postLive } from 'api/internal/live'
import { postVideo } from 'api/internal/media/create'
import { putVideo } from 'api/internal/media/update'
import { ChannelOut } from 'api/schema/channel'
import { VideoCreateIn, VideoUpdateIn, VideoOut } from 'api/schema/media'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { EncodeStatus, Fetch, FetchError, VideoType } from 'utils/constants/enum'
import { MEDIA_TITLE_MAX } from 'utils/functions/common'
import { datetimeHour, toDate } from 'utils/functions/datetime'
import { categoryName, IMAGE_ACCEPT } from 'utils/functions/media/common'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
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
import style from './Form.module.scss'
import LivePrepare from '../LivePrepare'
import VideoTypeSelect from '../TypeSelect'

const initData = (channels: ChannelOut[], data?: VideoOut): VideoCreateIn => ({
  channelUlid: data?.channel.ulid ?? channels.find((c) => c.isDefault)!.ulid,
  categoryUlid: data?.category.ulid ?? '',
  title: data?.title ?? '',
  content: data?.content ?? '',
  type: data?.type ?? VideoType.Normal,
  videoUpload: '',
  isLimited: data?.isLimited ?? false,
  isPublished: data?.isPublished ?? true,
  publishedAt: data?.publishedAt ?? datetimeHour(),
})

interface Props {
  channels: ChannelOut[]
  categories: CategoryOut[]
  data?: VideoOut
}

export default function ManageVideoForm(props: Props): React.JSX.Element {
  const { channels, categories, data } = props

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const { isUploading, percent, handleUpload } = useVideoUpload()
  const [video, setVideo] = useState<File>()
  const [startsAt, setStartsAt] = useState<Date>(data?.live?.startsAt ?? datetimeHour())
  const [values, setValues] = useState<VideoCreateIn>(initData(channels, data))

  const isEdit = !!data
  const isEncodeFailed = data?.encodeStatus === EncodeStatus.Failed
  const isLive = values.type === VideoType.Live
  const isVideo = !isLive && (!isEdit || isEncodeFailed)
  const isPublishedAtEdit = !data || toDate(data.publishedAt) > toDate()
  const submitName = isEdit ? t('action.save') : t('action.create')
  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const categoryOptions = [{ label: t('manage.form.unselected'), value: '' }, ...categories.map((c) => ({ label: categoryName(c, i18n.language), value: c.ulid }))]

  const isShort = values.type === VideoType.Short

  const handleType = (type: VideoType) => setValues({ ...values, type })
  const handleBack = () => router.push('/manage/video')
  const handleLimited = () => setValues({ ...values, isLimited: !values.isLimited })
  const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })
  const handlePublishedAt = (publishedAt: Date) => setValues({ ...values, publishedAt })
  const handleStartsAt = (startsAt: Date) => setStartsAt(startsAt)
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleFile = (file: File) => setValues({ ...values, thumbnail: file })
  const handleMovie = (file: File) => setVideo(file)

  const handleCreate = async (request: VideoCreateIn) => {
    const ret = await postVideo(request)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    handleToast(Fetch.Save, false)
    router.push(`/manage/video/${ret.value.ulid}`)
  }

  const handleCreateLive = async (request: VideoCreateIn) => {
    const { channelUlid, categoryUlid, title, content, isLimited, isPublished, publishedAt, thumbnail } = request
    const ret = await postLive({ channelUlid, categoryUlid, title, content, isLimited, isPublished, publishedAt, startsAt, thumbnail })
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    handleToast(Fetch.Save, false)
    router.push(`/manage/video/${ret.value.ulid}`)
  }

  const handleUpdate = async (ulid: string, request: VideoUpdateIn) => {
    const ret = await putVideo(ulid, request)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    handleToast(Fetch.Save, false)
  }

  const handleForm = async () => {
    const { channelUlid, ...request } = values
    const { categoryUlid, title, content, thumbnail } = request
    if (!validate({ channelUlid, categoryUlid, title, content, ...(!isEdit && { thumbnail }), ...(isVideo && { video }) })) return
    let videoUpload = ''
    if (isVideo && video) {
      const uploadRet = await handleUpload(video, channelUlid)
      if (uploadRet.isErr()) {
        handleToast(errorMessage(uploadRet.error, isEdit ? FetchError.Put : FetchError.Post), true)
        return
      }
      videoUpload = uploadRet.value
    }
    handleLoading(true)
    if (data) {
      await handleUpdate(data.ulid, { ...request, videoUpload })
    } else if (isLive) {
      await handleCreateLive(values)
    } else {
      await handleCreate({ ...values, videoUpload })
    }
    handleLoading(false)
  }

  const button = (
    <HStack gap="4">
      <Button name={isUploading ? t('manage.button.uploading', { percent }) : submitName} color="green" size="s" disabled={isUploading} loading={loading} onClick={handleForm} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Video" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          {isEncodeFailed && <Alert type="error">{t('manage.video.encodeFailedNotice')}</Alert>}
          {data && isLive && <LivePrepare ulid={data.ulid} />}
          <VideoTypeSelect value={values.type} disabled={isEdit} onSelect={handleType} />
          <ToggleField label={t('manage.form.publish')} isActive={values.isPublished} onClick={handlePublish} />
          <LimitedToggle channelUlid={values.channelUlid} isActive={values.isLimited} onClick={handleLimited} />
          <DateSelect label={t('manage.form.publishedAt')} value={values.publishedAt} mode="future" disabled={!isPublishedAtEdit} isTime onChange={handlePublishedAt} />
          {!isEdit && isLive && <DateSelect label={t('live.startsAt')} value={startsAt} mode="future" isTime onChange={handleStartsAt} />}
          <Select label={t('manage.form.channel')} value={values.channelUlid} name="channelUlid" options={channelOptions} full disabled={isEdit} onChange={handleSelect} />
          <Select label={t('manage.form.category')} value={values.categoryUlid} name="categoryUlid" error={error} options={categoryOptions} full required onChange={handleSelect} />
          <Input label={t('manage.form.title')} value={values.title} name="title" error={error} maxLength={MEDIA_TITLE_MAX} required onChange={handleInput} />
          <Textarea label={t('manage.form.content')} value={values.content} name="content" error={error} maxHeight="m" required onChange={handleText} />
          <InputFile label={t('manage.form.thumbnail')} accept={IMAGE_ACCEPT} error={error} required={!isEdit} onChange={handleFile} />
          {isVideo && <InputFile label={t('manage.form.video')} accept="video/*" error={error} required onChange={handleMovie} />}
          {isVideo && isShort && <p className={style.hint}>{t('manage.video.shortHint')}</p>}
        </VStack>
      </form>
    </Main>
  )
}
