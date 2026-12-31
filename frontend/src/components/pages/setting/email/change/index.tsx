import { useSuspenseQuery } from '@tanstack/react-query'
import { settingProfileQuery } from 'lib/query/options'
import EmailChange from './view'

export default function EmailChangePage(): React.JSX.Element {
  const { data: profile } = useSuspenseQuery(settingProfileQuery())

  return <EmailChange email={profile.email} />
}
