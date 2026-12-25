import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { putSettingNotification } from 'api/internal/user/setting'
import { UserNotificationIn, UserNotificationOut } from 'api/schema/user/setting'
import { FetchError } from 'utils/constants/enum'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import HStack from 'components/parts/Stack/Horizontal'
import SettingNotificationTable from '../Table'

interface Props {
  userNotification: UserNotificationOut
}

export default function SettingNotificationEdit(props: Props): React.JSX.Element {
  const { userNotification } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { updateUser } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [values, setValues] = useState<UserNotificationIn>(userNotification)

  const handleBack = () => router.push('/setting/notification')
  const handleChange = (next: Partial<UserNotificationIn>) => setValues((prev) => ({ ...prev, ...next }))

  const handleSubmit = async () => {
    handleLoading(true)
    const ret = await putSettingNotification(values)
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(FetchError.Put, true)
      return
    }
    await updateUser()
    handleLoading(false)
    handleBack()
  }

  const button = (
    <HStack gap="4">
      <Button name={t('action.save')} color="green" size="s" loading={loading} onClick={handleSubmit} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title={t('setting.notification.title')} type="table" size="l" button={button}>
      <SettingNotificationTable values={values} onChange={handleChange} />
    </Main>
  )
}
