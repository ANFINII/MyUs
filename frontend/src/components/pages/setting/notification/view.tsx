import { useTranslation } from 'react-i18next'
import { UserNotificationOut } from 'api/schema/user/setting'
import { notificationKeys } from 'utils/constants/notification'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Toggle from 'components/parts/Input/Toggle'
import HStack from 'components/parts/Stack/Horizontal'
import Table from 'components/parts/Table'
import TableRow from 'components/parts/Table/Row'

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
      <Table>
        <TableRow label={t('setting.notification.title')} isIndent>
          {t('setting.notification.description')}
        </TableRow>
        <TableRow label={t('message.sound')} isIndent>
          {t(`message.sound${userNotification.chatSound}`)}
        </TableRow>
        {notificationKeys.map((key) => (
          <TableRow key={key} label={t('setting.notification.item', { name: key.slice(2) })} isIndent>
            <HStack gap="6">
              <Toggle isActive={userNotification[key]} disable />
              <span>{t(`setting.notification.itemDescription.${key}`)}</span>
            </HStack>
          </TableRow>
        ))}
      </Table>
    </Main>
  )
}
