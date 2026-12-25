import { useTranslation } from 'react-i18next'
import { UserNotificationOut } from 'api/schema/user/setting'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import SettingNotificationTable from './Table'

interface Props {
  userNotification: UserNotificationOut
}

export default function SettingNotification(props: Props): React.JSX.Element {
  const { userNotification } = props

  const router = useRouter()
  const { t } = useTranslation()

  const handleEdit = () => router.push('/setting/notification/edit')
  const button = <Button name={t('action.edit')} color="blue" size="s" onClick={handleEdit} />

  return (
    <Main title={t('setting.notification.title')} type="table" size="l" button={button}>
      <SettingNotificationTable values={userNotification} />
    </Main>
  )
}
