import { useSuspenseQuery } from '@tanstack/react-query'
import { settingNotificationQuery } from 'lib/query/options'
import SettingNotificationEdit from './view'

export default function SettingNotificationEditPage(): React.JSX.Element {
  const { data: userNotification } = useSuspenseQuery(settingNotificationQuery())

  return <SettingNotificationEdit userNotification={userNotification} />
}
