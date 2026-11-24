import { useTranslation } from 'react-i18next'
import Main from 'components/layout/Main'
import BackError from 'components/widgets/Status/Back'

export default function Unexpected(): React.JSX.Element {
  const { t } = useTranslation()

  return (
    <Main title="Unexpected Error" type="table">
      <BackError content={t('status.unexpected')} />
    </Main>
  )
}
