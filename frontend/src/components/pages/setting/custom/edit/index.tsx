import { useSuspenseQuery } from '@tanstack/react-query'
import { settingCustomQuery } from 'lib/query/options'
import SettingCustomEdit from './view'

export default function SettingCustomEditPage(): React.JSX.Element {
  const { data: userCustom } = useSuspenseQuery(settingCustomQuery())

  return <SettingCustomEdit userCustom={userCustom} />
}
