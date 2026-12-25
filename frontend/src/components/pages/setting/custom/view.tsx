import { useTranslation } from 'react-i18next'
import { UserCustomOut } from 'api/schema/user/setting'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import SettingCustomTable from './Table'

interface Props {
  userCustom: UserCustomOut
}

export default function SettingCustom(props: Props): React.JSX.Element {
  const { userCustom } = props

  const router = useRouter()
  const { t } = useTranslation()

  const handleEdit = () => router.push('/setting/custom/edit')
  const button = <Button name={t('action.edit')} color="blue" size="s" onClick={handleEdit} />

  return (
    <Main title={t('setting.custom.title')} type="table" size="l" button={button}>
      <SettingCustomTable values={userCustom}>
        {userCustom.ais.length > 0
          ? userCustom.ais.map((ai) => `${ai.provider}・${t('setting.custom.aiSuffix', { suffix: ai.keySuffix })}`).join(' / ')
          : t('setting.custom.aiNotConnected')}
      </SettingCustomTable>
    </Main>
  )
}
