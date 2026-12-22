import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postVideo } from 'api/internal/media/create'
import { ChannelOut } from 'api/schema/channel'
import { VideoCreateIn } from 'api/schema/media'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { FetchError } from 'utils/constants/enum'
import { datetimeHour } from 'utils/functions/datetime'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import { useVideoUpload } from 'components/hooks/useVideoUpload'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import InputFile from 'components/parts/Input/File'
import ToggleField from 'components/parts/Input/ToggleField'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import PlanHint from 'components/widgets/PlanHint'
import ManageMediaForm, { MediaFormValues } from '../../_container/MediaForm'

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
  const { isUploading, percent, handleUpload } = useVideoUpload()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [video, setVideo] = useState<File>()
  const [values, setValues] = useState<VideoCreateIn>({ channelUlid, categoryUlid: '', title: '', content: '', videoUpload: '', isAdShown: true, isLimited: false, isPublished: true, publishedAt: datetimeHour() })

  const handleBack = () => router.push('/manage/video')
  const handleAdShown = () => setValues({ ...values, isAdShown: !values.isAdShown })
  const handleChannel = (channelUlid: string) => setValues({ ...values, channelUlid })
  const handleFields = (fields: Partial<MediaFormValues>) => setValues({ ...values, ...fields })
  const handleFile = (file: File) => setValues({ ...values, thumbnail: file })
  const handleMovie = (file: File) => setVideo(file)

  const handleForm = async () => {
    const { channelUlid, categoryUlid, title, content, thumbnail } = values
    if (!validate({ channelUlid, categoryUlid, title, content, thumbnail, video }) || video === undefined) return
    const uploadRet = await handleUpload(video, channelUlid)
    if (uploadRet.isErr()) {
      handleToast(errorMessage(uploadRet.error, FetchError.Post), true)
      return
    }
    handleLoading(true)
    const ret = await postVideo({ ...values, videoUpload: uploadRet.value })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push({ pathname: '/manage/video', query: { channel: channelUlid } })
  }

  const button = (
    <HStack gap="4">
      <Button name={isUploading ? t('manage.button.uploading', { percent }) : t('action.create')} color="green" size="s" disabled={isUploading} loading={loading} onClick={handleForm} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Video" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="" encType="multipart/form-data">
        <VStack gap="8">
          <ManageMediaForm channels={channels} categories={categories} channelUlid={values.channelUlid} values={values} error={error} onChannel={handleChannel} onChange={handleFields} />
          <InputFile label={t('manage.form.thumbnail')} accept="image/*" error={error} required onChange={handleFile} />
          <InputFile label={t('manage.form.video')} accept="video/*" error={error} required onChange={handleMovie} />
          <ToggleField label={t('manage.form.advertise')} isActive={values.isAdShown || !user.isVideoAdOff} disable={!user.isVideoAdOff} onClick={user.isVideoAdOff ? handleAdShown : undefined} />
          {!user.isVideoAdOff && <PlanHint text={t('manage.form.adPlanHint')} />}
        </VStack>
      </form>
    </Main>
  )
}
