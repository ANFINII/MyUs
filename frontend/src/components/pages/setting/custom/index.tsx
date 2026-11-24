import { useSuspenseQuery } from '@tanstack/react-query'
import { settingCustomQuery } from 'lib/query/options'
import SettingCustom from './view'

export default function SettingCustomPage(): React.JSX.Element {
  const { data: userCustom } = useSuspenseQuery(settingCustomQuery())

  return <SettingCustom userCustom={userCustom} />
}
