import { useSuspenseQuery } from '@tanstack/react-query'
import { emailChangeQuery } from 'lib/query/options'
import { useRouter } from 'components/hooks/useRouter'
import EmailConfirm from './view'

export default function EmailConfirmPage(): React.JSX.Element {
  const router = useRouter()
  const token = String(router.query.token ?? '')
  const { data } = useSuspenseQuery(emailChangeQuery(token))

  return <EmailConfirm token={token} email={data.email} />
}
