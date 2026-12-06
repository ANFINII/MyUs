import { useSuspenseQuery } from '@tanstack/react-query'
import { quipsQuery } from 'lib/query/options'
import { quipTab } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'
import Quips from './view'

export default function QuipsPage(): React.JSX.Element {
  const router = useRouter()
  const { user } = useUser()
  const tab = quipTab(router.query, user.isActive)

  const { data } = useSuspenseQuery(quipsQuery(tab))

  return <Quips key={tab} data={data} tab={tab} />
}
