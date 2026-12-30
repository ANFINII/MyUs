import { useSuspenseQuery } from '@tanstack/react-query'
import { rankingQuery } from 'lib/query/options'
import { rankingParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Ranking from './view'

export default function RankingPage(): React.JSX.Element {
  const router = useRouter()
  const params = rankingParams(router.query)
  const { data } = useSuspenseQuery(rankingQuery(params))

  return <Ranking data={data} params={params} />
}
