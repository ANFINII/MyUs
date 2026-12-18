import { QuipOut } from 'api/schema/quip'
import { metaTitle } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import QuipHeader from 'components/widgets/Quip/Header'
import QuipItem from 'components/widgets/Quip/Item'
import QuipTrend from 'components/widgets/Quip/Trend'
import style from '../Quip.module.scss'

interface Props {
  data: QuipOut
}

export default function QuipDetail(props: Props): React.JSX.Element {
  const { data } = props

  const router = useRouter()

  const handleBack = () => router.push('/quip')

  return (
    <Main title="Quip" metaTitle={metaTitle({ title: data.text.replace(/\s+/g, ' ').slice(0, 30), owner: data.author.nickname })} size="m" isHeader={false}>
      <div className={style.page}>
        <div className={style.main}>
          <div className={style.quip}>
            <QuipHeader title="Quip" href="/quip" />
            <QuipItem quip={data} onDelete={handleBack} />
          </div>
        </div>
        <QuipTrend className={style.side} />
      </div>
    </Main>
  )
}
