import { useSuspenseQuery } from '@tanstack/react-query'
import { settingMypageQuery } from 'lib/query/options'
import SettingMypageEdit from './view'

export default function SettingMypageEditPage(): React.JSX.Element {
  const { data: mypage } = useSuspenseQuery(settingMypageQuery())

  return <SettingMypageEdit mypage={mypage} />
}
