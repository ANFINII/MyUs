import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postChannel } from 'api/internal/channel'
import { ChannelIn } from 'api/schema/channel/channel'
import { FetchError } from 'utils/constants/enum'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import HStack from 'components/parts/Stack/Horizontal'
import ChannelForm from '../Form'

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
      <ChannelForm values={values} avatar="" error={error} onChange={setValues} />
    </Main>
  )
}
