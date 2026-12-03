import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { postChannel } from 'api/internal/channel'
import { ChannelIn } from 'api/schema/channel'
import { FetchError } from 'utils/constants/enum'
import { previewUrl } from 'utils/functions/file'
import { useApiError } from 'components/hooks/useApiError'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import HStack from 'components/parts/Stack/Horizontal'
import ChannelForm from '../ChannelForm'

const initChannel: ChannelIn = {
  name: '',
  description: '',
}

export default function ChannelCreate(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const { message, handleError } = useApiError()
  const [avatarFile, setAvatarFile] = useState<File>()
  const [avatarPreview, setAvatarPreview] = useState<string>()
  const [values, setValues] = useState<ChannelIn>(initChannel)

  const handleBack = () => router.push('/manage/channel')

  const handleAvatar = (file: File) => {
    setAvatarFile(file)
    setAvatarPreview(previewUrl(file, avatarPreview))
  }

  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })

  const handleSubmit = async () => {
    if (loading) return
    const { name } = values
    if (!validate({ name })) return
    handleLoading(true)
    const ret = await postChannel({ ...values, avatarFile })
    handleLoading(false)
    if (ret.isErr()) {
      const message = ret.error.message
      handleError(FetchError.Post, message)
      return
    }
    handleBack()
  }

  const button = (
    <HStack gap="4">
      <Button color="green" size="s" name={t('action.create')} loading={loading} onClick={handleSubmit} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main metaTitle={t('setting.channelCreate.title')} size="s" isFooter>
      <ChannelForm
        title={t('setting.channelCreate.title')}
        message={message}
        values={values}
        avatarUrl={avatarPreview ?? ''}
        error={error}
        button={button}
        onAvatar={handleAvatar}
        onInput={handleInput}
        onText={handleText}
      />
    </Main>
  )
}
