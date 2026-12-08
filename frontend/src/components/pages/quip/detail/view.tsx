import { useTranslation } from 'react-i18next'
import { QuipOut } from 'api/schema/quip'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import QuipItem from 'components/widgets/Quip/Item'
import style from '../Quip.module.scss'

interface Props {
  data: QuipOut
}

export default function QuipDetail(props: Props): React.JSX.Element {
  const { data } = props

  const router = useRouter()
  const { t } = useTranslation()

  const handleBack = () => router.push('/quip')

  return (
    <Main title="Quip" size="m">
      <div className={style.quip}>
        <div>
          <Button color="white" size="s" name={t('quip.back')} onClick={handleBack} />
        </div>
        <QuipItem quip={data} onDelete={handleBack} />
      </div>
    </Main>
  )
}
