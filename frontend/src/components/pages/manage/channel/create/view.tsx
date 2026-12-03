import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postChannel } from 'api/internal/channel'
import { ChannelIn } from 'api/schema/channel'
import { FetchError } from 'utils/constants/enum'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import InputFile from 'components/parts/Input/File'
import Textarea from 'components/parts/Input/Textarea'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import style from '../../Form.module.scss'

const initChannel: ChannelIn = {
  name: '',
  description: '',
}

export default function ChannelCreate(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [values, setValues] = useState<ChannelIn>(initChannel)

  const handleBack = () => router.push('/manage/channel')
  const handleAvatar = (file: File) => setValues({ ...values, avatarFile: file })
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setValues({ ...values, [e.target.name]: e.target.value })

  const handleForm = async () => {
    if (loading) return
    const { name } = values
    if (!validate({ name })) return
    handleLoading(true)
    const ret = await postChannel(values)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    handleBack()
  }

  const button = (
    <HStack gap="4">
      <Button color="green" size="s" name={t('action.create')} loading={loading} onClick={handleForm} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Channel" type="table" size="l" isFooter={false} button={button}>
      <form method="POST" action="">
        <VStack gap="8">
          <Input label={t('setting.channelCreate.name')} name="name" maxLength={50} required error={error} onChange={handleInput} />
          <Textarea label={t('setting.channelCreate.description')} name="description" className={style.content} onChange={handleText} />
          <InputFile label={t('setting.channelCreate.avatar')} accept="image/*" onChange={handleAvatar} />
        </VStack>
      </form>
    </Main>
  )
}
