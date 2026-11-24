import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from 'lib/query/keys'
import { UserCustomOut } from 'types/internal/user'
import { putSettingCustom } from 'api/internal/setting'
import { BarColor, FetchError, PlayerColor } from 'utils/constants/enum'
import { barColorMap, playerColorMap } from 'utils/constants/map'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import ColorSelect from 'components/parts/Input/ColorSelect'
import Toggle from 'components/parts/Input/Toggle'
import HStack from 'components/parts/Stack/Horizontal'
import Table from 'components/parts/Table'
import TableRow from 'components/parts/Table/Row'
import style from '../../Setting.module.scss'

interface Props {
  userCustom: UserCustomOut
}

export default function SettingCustomEdit(props: Props): React.JSX.Element {
  const { userCustom } = props

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { updateUser } = useUser()
  const { loading, handleLoading } = useLoading()
  const { toast, handleToast } = useToast()
  const [values, setValues] = useState<UserCustomOut>(userCustom)

  const barColorOptions = Object.values(BarColor).map((color) => ({ value: color, label: t(`setting.custom.barColors.${color}`), color: barColorMap[color] }))
  const playerColorOptions = Object.values(PlayerColor).map((color) => ({ value: color, label: t(`setting.custom.playerColors.${color}`), color: playerColorMap[color] }))

  const handleBack = () => router.push('/setting/custom')
  const handleAdvertise = () => setValues((prev) => ({ ...prev, isAdvertise: !prev.isAdvertise }))
  const handleBarColor = (barColor: BarColor) => setValues((prev) => ({ ...prev, barColor }))
  const handlePlayerColor = (playerColor: PlayerColor) => setValues((prev) => ({ ...prev, playerColor }))

  const handleSubmit = async () => {
    handleLoading(true)
    const ret = await putSettingCustom(values)
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(FetchError.Put, true)
      return
    }
    await updateUser()
    await queryClient.invalidateQueries({ queryKey: queryKeys.settingCustom })
    handleLoading(false)
    handleBack()
  }

  const button = (
    <HStack gap="4">
      <Button color="green" size="s" name={t('setting.button.save')} loading={loading} onClick={handleSubmit} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title={t('setting.custom.title')} type="table" size="l" toast={toast} button={button}>
      <Table>
        <TableRow isIndent label={t('setting.custom.title')}>
          {t('setting.custom.description')}
        </TableRow>
        <TableRow isIndent label={t('setting.custom.advertise')}>
          {values.plan === 'Free' ? <Toggle isActive={values.isAdvertise} disable /> : <Toggle isActive={values.isAdvertise} onClick={handleAdvertise} />}
        </TableRow>
        <TableRow isIndent label={t('setting.custom.barColor')}>
          <ColorSelect options={barColorOptions} value={values.barColor} className={style.color_select} onChange={handleBarColor} />
        </TableRow>
        <TableRow isIndent label={t('setting.custom.playerColor')}>
          <ColorSelect options={playerColorOptions} value={values.playerColor} className={style.color_select} onChange={handlePlayerColor} />
        </TableRow>
      </Table>
    </Main>
  )
}
