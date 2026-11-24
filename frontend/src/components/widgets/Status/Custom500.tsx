import { useTranslation } from 'react-i18next'
import Main from 'components/layout/Main'
import BackError from 'components/widgets/Status/Back'

export default function Custom500(): React.JSX.Element {
  const { t } = useTranslation()

  return (
    <Main title="500 Server Error" type="table">
      <BackError content={t('status.serverError')} />
    </Main>
  )
}
